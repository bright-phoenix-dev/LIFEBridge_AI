import type { IncidentInput } from '../schemas/incidentInput.js';
import {
  AnalyzeSuccessResponseSchema,
  type AnalyzeSuccessResponse,
  type IncidentCategory,
} from '../schemas/analysisResult.js';

/** Result returned to the UI: either verified AI output or deterministic fallback trigger. */
export type AnalysisClientResult =
  | { kind: 'ai'; data: AnalyzeSuccessResponse; fromCache: boolean }
  | {
      kind: 'fallback';
      reasonMessage: string;
      suggestedCategory: IncidentCategory;
    };

const DEBOUNCE_WINDOW_MS = 800;
const CLIENT_TIMEOUT_MS = 22_000;

/** Creates a deterministic fingerprint for identical-request caching. */
export function buildRequestFingerprint(input: IncidentInput): string {
  const imageSig = input.images.map((i) => `${i.sizeBytes}:${i.dataBase64.slice(0, 32)}`).join('|');
  const audioSig = input.audio
    ? `${input.audio.durationSec}:${input.audio.dataBase64.slice(0, 32)}`
    : '';
  const locSig = `${input.location?.placeName ?? ''}:${input.location?.coords?.lat ?? ''},${input.location?.coords?.lng ?? ''}`;
  return JSON.stringify([input.text.trim(), input.responseLanguage, imageSig, audioSig, locSig]);
}

function inferFallbackCategory(text: string): IncidentCategory {
  const lower = text.toLowerCase();
  if (/flood|paani|पानी|baadh|बाढ़/.test(lower)) return 'flood';
  if (/fire|aag|आग|smoke|धुआं/.test(lower)) return 'fire';
  if (/accident|crash|दुर्घटना|takkar/.test(lower)) return 'accident';
  if (/missing|lapata|लापता|lost child/.test(lower)) return 'missing_person';
  if (/bleed|unconscious|heart|चोट|बेहोश|medical/.test(lower)) return 'medical';
  if (/food|ration|राशन|भूख/.test(lower)) return 'food_shortage';
  return 'public_safety';
}

/**
 * Single client-side analysis service:
 * - Caches identical requests in memory
 * - Debounces rapid repeat clicks & shares in-flight promises
 * - Falls back cleanly to the deterministic no-AI checklist on any failure
 */
export class AnalysisClient {
  private readonly cache = new Map<string, AnalyzeSuccessResponse>();
  private readonly inFlight = new Map<string, Promise<AnalysisClientResult>>();
  private lastClickAt = 0;
  private readonly fetchImpl: typeof fetch;
  private readonly endpoint: string;

  public constructor(options: { fetchImpl?: typeof fetch; endpoint?: string } = {}) {
    this.fetchImpl = options.fetchImpl ?? ((input, init) => fetch(input, init));
    this.endpoint = options.endpoint ?? '/api/analyze';
  }

  /** Submits an incident report or returns a cached/fallback result. */
  public async analyze(
    input: IncidentInput,
    now: number = Date.now(),
  ): Promise<AnalysisClientResult> {
    const key = buildRequestFingerprint(input);
    const cached = this.cache.get(key);
    if (cached) {
      return { kind: 'ai', data: cached, fromCache: true };
    }

    const active = this.inFlight.get(key);
    if (active) return active;

    if (now - this.lastClickAt < DEBOUNCE_WINDOW_MS && this.inFlight.size > 0) {
      const firstActive = this.inFlight.values().next().value;
      if (firstActive) return firstActive;
    }
    this.lastClickAt = now;

    const promise = this.executeRequest(input, key);
    this.inFlight.set(key, promise);
    try {
      return await promise;
    } finally {
      this.inFlight.delete(key);
    }
  }

  private async executeRequest(
    input: IncidentInput,
    cacheKey: string,
  ): Promise<AnalysisClientResult> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), CLIENT_TIMEOUT_MS);

    try {
      const res = await this.fetchImpl(this.endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
        signal: controller.signal,
      });

      const json: unknown = await res.json();
      if (!res.ok) {
        const msg =
          typeof json === 'object' &&
          json !== null &&
          'error' in json &&
          typeof (json as { error?: { message?: unknown } }).error?.message === 'string'
            ? (json as { error: { message: string } }).error.message
            : 'AI analysis is unavailable. Showing the offline safety checklist instead.';
        return {
          kind: 'fallback',
          reasonMessage: msg,
          suggestedCategory: inferFallbackCategory(input.text),
        };
      }

      const validated = AnalyzeSuccessResponseSchema.parse(json);
      this.cache.set(cacheKey, validated);
      return { kind: 'ai', data: validated, fromCache: false };
    } catch {
      return {
        kind: 'fallback',
        reasonMessage: 'Could not reach AI analysis. Showing the offline safety checklist instead.',
        suggestedCategory: inferFallbackCategory(input.text),
      };
    } finally {
      clearTimeout(timer);
    }
  }

  /** Clears cached responses (for testing). */
  public clearCache(): void {
    this.cache.clear();
  }
}
