import type { GeminiAnalysisPayload } from '../schemas/analysisResult.js';
import type { IncidentInput } from '../schemas/incidentInput.js';
import { SafeApiError } from './errorMapper.js';
import { resolveGeminiModel } from './modelConfig.js';
import { sanitizeAndValidateOutput } from './outputSanitizer.js';
import { buildUserTextBlock, GEMINI_RESPONSE_SCHEMA, SYSTEM_PROMPT } from './promptBuilder.js';

/** Vercel serverless `maxDuration` in seconds for `/api/analyze`. */
export const FUNCTION_MAX_DURATION_SEC = 25;

/** Minimum headroom kept below `maxDuration` so 504 + fallback reach the client. */
export const TIMEOUT_HEADROOM_MS = 4_000;

/** Maximum safe Gemini timeout (at least 4s below `maxDuration`). */
export const MAX_SAFE_GEMINI_TIMEOUT_MS = FUNCTION_MAX_DURATION_SEC * 1000 - TIMEOUT_HEADROOM_MS;

/** Default timeout kept safely below a 25s serverless `maxDuration` (6s headroom). */
export const DEFAULT_GEMINI_TIMEOUT_MS = 19_000;
const MAX_OUTPUT_TOKENS = 1400;

/** Resolves `GEMINI_TIMEOUT_MS` from env, capped at least 4s below `maxDuration`. */
export function resolveGeminiTimeoutMs(
  env: Record<string, string | undefined> = process.env,
  maxDurationSec: number = FUNCTION_MAX_DURATION_SEC,
): number {
  const safeCeiling = Math.max(1_000, maxDurationSec * 1000 - TIMEOUT_HEADROOM_MS);
  const raw = env.GEMINI_TIMEOUT_MS?.trim();
  if (!raw) return Math.min(DEFAULT_GEMINI_TIMEOUT_MS, safeCeiling);
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return Math.min(DEFAULT_GEMINI_TIMEOUT_MS, safeCeiling);
  }
  return Math.min(Math.round(parsed), safeCeiling);
}

interface GeminiPart {
  text?: string;
  inlineData?: { mimeType: string; data: string };
}

interface GeminiCandidateResponse {
  candidates?: Array<{
    content?: { parts?: Array<{ text?: string }> };
    finishReason?: string;
  }>;
}

export interface GeminiCallOptions {
  apiKey: string;
  model?: string;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
}

function buildMultimodalParts(input: IncidentInput): GeminiPart[] {
  const parts: GeminiPart[] = [{ text: buildUserTextBlock(input) }];
  for (const img of input.images) {
    parts.push({ inlineData: { mimeType: img.mimeType, data: img.dataBase64 } });
  }
  if (input.audio) {
    parts.push({
      inlineData: {
        mimeType: input.audio.mimeType,
        data: input.audio.dataBase64,
      },
    });
  }
  return parts;
}

function buildThinkingConfig(model: string): Record<string, unknown> | undefined {
  if (/^gemini-3(?:\.|[-_]|$)/i.test(model)) {
    return { thinkingLevel: 'minimal' };
  }
  if (/^gemini-2\.5(?:[-_]|$)/i.test(model)) {
    return { thinkingBudget: 0 };
  }
  return undefined;
}

/** Builds Gemini `generationConfig`, setting family-specific thinking options. */
export function buildGenerationConfig(model: string): Record<string, unknown> {
  const base: Record<string, unknown> = {
    responseMimeType: 'application/json',
    responseSchema: GEMINI_RESPONSE_SCHEMA,
    maxOutputTokens: MAX_OUTPUT_TOKENS,
    temperature: 0.2,
  };
  const thinkingConfig = buildThinkingConfig(model);
  if (thinkingConfig) {
    base.thinkingConfig = thinkingConfig;
  }
  return base;
}

function mapHttpStatus(status: number): SafeApiError {
  if (status === 401 || status === 403) return new SafeApiError(401, 'UNAUTHORIZED');
  if (status === 404) return new SafeApiError(404, 'MODEL_UNAVAILABLE');
  if (status === 429) return new SafeApiError(429, 'RATE_LIMITED');
  return new SafeApiError(502, 'BAD_AI_OUTPUT');
}

async function invokeGeminiOnce(
  input: IncidentInput,
  model: string,
  options: GeminiCallOptions,
  signal: AbortSignal,
): Promise<string> {
  const fetcher = options.fetchImpl ?? fetch;
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model,
  )}:generateContent`;

  const response = await fetcher(endpoint, {
    method: 'POST',
    signal,
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': options.apiKey,
    },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
      contents: [{ role: 'user', parts: buildMultimodalParts(input) }],
      generationConfig: buildGenerationConfig(model),
    }),
  });

  if (!response.ok) {
    throw mapHttpStatus(response.status);
  }

  const data = (await response.json()) as GeminiCandidateResponse;
  const candidate = data.candidates?.[0];
  const rawText = candidate?.content?.parts?.[0]?.text;

  if (!rawText || candidate?.finishReason === 'MAX_TOKENS') {
    throw new SafeApiError(502, 'BAD_AI_OUTPUT');
  }
  return rawText;
}

/**
 * Single AI service calling Gemini with text, images, and audio in one request.
 * Retries once on malformed JSON/schema failure, enforces a timeout under
 * `maxDuration`, and sanitizes/validates the response before returning.
 */
export async function analyzeWithGemini(
  input: IncidentInput,
  options: GeminiCallOptions,
): Promise<GeminiAnalysisPayload> {
  if (!options.apiKey) {
    throw new SafeApiError(401, 'UNAUTHORIZED');
  }

  const model = options.model?.trim() || resolveGeminiModel();
  const controller = new AbortController();
  const timeoutMs = options.timeoutMs ?? resolveGeminiTimeoutMs();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    for (let attempt = 0; attempt < 2; attempt += 1) {
      const rawText = await invokeGeminiOnce(input, model, options, controller.signal);
      try {
        const parsed: unknown = JSON.parse(rawText);
        return sanitizeAndValidateOutput(parsed);
      } catch {
        if (attempt === 1) {
          throw new SafeApiError(502, 'BAD_AI_OUTPUT');
        }
      }
    }
    throw new SafeApiError(502, 'BAD_AI_OUTPUT');
  } catch (err) {
    if (err instanceof SafeApiError) throw err;
    if (err instanceof Error && err.name === 'AbortError') {
      throw new SafeApiError(504, 'TIMEOUT');
    }
    throw new SafeApiError(502, 'BAD_AI_OUTPUT');
  } finally {
    clearTimeout(timer);
  }
}
