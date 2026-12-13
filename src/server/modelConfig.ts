/** Default Gemini model used when `GEMINI_MODEL` is unset. */
export const DEFAULT_GEMINI_MODEL = 'gemini-3.1-flash-lite';

/** Resolves the configured Gemini model from `env.GEMINI_MODEL` or the default. */
export function resolveGeminiModel(env: Record<string, string | undefined> = process.env): string {
  const configured = env.GEMINI_MODEL?.trim();
  return configured ? configured : DEFAULT_GEMINI_MODEL;
}
