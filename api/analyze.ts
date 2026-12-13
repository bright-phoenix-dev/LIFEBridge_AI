import type { AnalyzeSuccessResponse } from '../src/schemas/analysisResult.js';
import { IncidentInputSchema } from '../src/schemas/incidentInput.js';
import { mapToSafeError, SafeApiError } from '../src/server/errorMapper.js';
import { analyzeWithGemini, resolveGeminiTimeoutMs } from '../src/server/geminiService.js';
import { resolveGeminiModel } from '../src/server/modelConfig.js';
import { analyzeRateLimiter, type SlidingWindowRateLimiter } from '../src/server/rateLimiter.js';

/** Serverless maxDuration configuration (must exceed Gemini timeout). */
export const config = { maxDuration: 25 };

const SECURITY_HEADERS: Record<string, string> = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
};

/** Minimal HTTP request/response contracts compatible with Vercel/Node handlers. */
export interface HandlerRequest {
  method?: string;
  headers: Record<string, string | string[] | undefined>;
  body: unknown;
}

/** Minimal HTTP response contract compatible with Vercel/Node handlers. */
export interface HandlerResponse {
  status: (code: number) => HandlerResponse;
  setHeader: (name: string, value: string) => void;
  json: (payload: unknown) => void;
}

/** Injectable runtime dependencies for `/api/analyze` unit and integration tests. */
export interface HandlerDependencies {
  fetchImpl?: typeof fetch;
  rateLimiter?: SlidingWindowRateLimiter;
  timeoutMs?: number;
  env?: Record<string, string | undefined>;
}

function extractClientIp(headers: HandlerRequest['headers']): string {
  const forwarded = headers['x-forwarded-for'];
  const first = Array.isArray(forwarded) ? forwarded[0] : forwarded;
  return first?.split(',')[0]?.trim() || 'unknown';
}

function applySecurityHeaders(res: HandlerResponse): void {
  for (const [key, value] of Object.entries(SECURITY_HEADERS)) {
    res.setHeader(key, value);
  }
}

/**
 * Core `/api/analyze` handler with dependency injection for mocked testing.
 * Never logs or exposes `GEMINI_API_KEY`.
 */
export async function handleAnalyzeRequest(
  req: HandlerRequest,
  res: HandlerResponse,
  deps: HandlerDependencies = {},
): Promise<void> {
  applySecurityHeaders(res);

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    res.status(405).json({
      error: {
        code: 'BAD_REQUEST',
        message: 'Method not allowed.',
        fallbackSuggested: false,
      },
    });
    return;
  }

  const limiter = deps.rateLimiter ?? analyzeRateLimiter;
  const limit = limiter.check(extractClientIp(req.headers));
  if (!limit.allowed) {
    res.setHeader('Retry-After', String(limit.retryAfterSec));
    const mapped = mapToSafeError(new SafeApiError(429, 'RATE_LIMITED'));
    res.status(mapped.status).json(mapped.body);
    return;
  }

  const parsedInput = IncidentInputSchema.safeParse(req.body);
  if (!parsedInput.success) {
    const mapped = mapToSafeError(new SafeApiError(400, 'BAD_REQUEST'));
    res.status(mapped.status).json(mapped.body);
    return;
  }

  const env = deps.env ?? process.env;
  const apiKey = env.GEMINI_API_KEY ?? '';
  const model = resolveGeminiModel(env);

  try {
    const payload = await analyzeWithGemini(parsedInput.data, {
      apiKey,
      model,
      timeoutMs: deps.timeoutMs ?? resolveGeminiTimeoutMs(env, config.maxDuration),
      fetchImpl: deps.fetchImpl,
    });

    const body: AnalyzeSuccessResponse = {
      sourceMode: 'ai_unverified',
      verificationLabel: 'AI-generated, unverified',
      disclaimer: 'If anyone is in immediate danger, call emergency services first.',
      analysis: payload.analysis,
      actionPlan: payload.actionPlan,
    };
    res.status(200).json(body);
  } catch (err) {
    const mapped = mapToSafeError(err);
    res.status(mapped.status).json(mapped.body);
  }
}

/** Default serverless entry point for `/api/analyze`. */
export default function handler(req: HandlerRequest, res: HandlerResponse): Promise<void> {
  return handleAnalyzeRequest(req, res);
}
