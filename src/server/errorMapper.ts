import type { AnalyzeErrorResponse } from '../schemas/analysisResult.js';

/** Typed server error carrying an HTTP status and safe public code. */
export class SafeApiError extends Error {
  public readonly status: 400 | 401 | 404 | 429 | 502 | 504;
  public readonly code: AnalyzeErrorResponse['error']['code'];

  public constructor(
    status: 400 | 401 | 404 | 429 | 502 | 504,
    code: AnalyzeErrorResponse['error']['code'],
  ) {
    super(code);
    this.name = 'SafeApiError';
    this.status = status;
    this.code = code;
  }
}

const FRIENDLY_MESSAGES: Record<AnalyzeErrorResponse['error']['code'], string> = {
  BAD_REQUEST: 'Please add a message, a photo, or a voice note and try again.',
  UNAUTHORIZED:
    'AI analysis is temporarily unavailable due to a service configuration issue. Showing the offline safety checklist instead.',
  MODEL_UNAVAILABLE:
    'The AI model is currently unavailable. Showing the offline safety checklist instead.',
  RATE_LIMITED:
    'AI analysis is busy right now due to high demand. Showing the offline safety checklist instead.',
  BAD_AI_OUTPUT:
    'The AI response could not be verified safely. Showing the offline safety checklist instead.',
  TIMEOUT: 'AI analysis took too long, so the offline safety checklist is shown instead.',
};

/** Maps any internal/upstream error to a safe HTTP status and friendly body. */
export function mapToSafeError(err: unknown): {
  status: number;
  body: AnalyzeErrorResponse;
} {
  if (err instanceof SafeApiError) {
    return {
      status: err.status,
      body: {
        error: {
          code: err.code,
          message: FRIENDLY_MESSAGES[err.code],
          fallbackSuggested: err.status !== 400,
        },
      },
    };
  }

  return {
    status: 502,
    body: {
      error: {
        code: 'BAD_AI_OUTPUT',
        message: FRIENDLY_MESSAGES.BAD_AI_OUTPUT,
        fallbackSuggested: true,
      },
    },
  };
}
