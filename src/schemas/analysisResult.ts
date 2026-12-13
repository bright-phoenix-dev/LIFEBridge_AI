import { z } from 'zod';
import { LanguageSchema } from './incidentInput.js';

/** Allowed incident categories aligned with the deterministic fallback guides. */
export const IncidentCategorySchema = z.enum([
  'flood',
  'accident',
  'medical',
  'missing_person',
  'fire',
  'food_shortage',
  'public_safety',
  'other',
  'non_emergency',
]);

/** Incident category union type. */
export type IncidentCategory = z.infer<typeof IncidentCategorySchema>;

/** Strict resource type keys mapped by code to `src/data/resources.ts`. */
export const ResourceTypeSchema = z.enum([
  'emergency_112',
  'ambulance',
  'fire_service',
  'police',
  'disaster_management',
  'child_helpline',
  'women_helpline',
  'mental_health',
  'cyber_crime',
  'road_accident',
]);

/** Resource type key. */
export type ResourceType = z.infer<typeof ResourceTypeSchema>;

/** Urgency classification with reasoning and 0–1 confidence score. */
export const UrgencySchema = z.object({
  level: z.enum(['critical', 'high', 'medium', 'low']),
  reasoning: z.string().trim().min(1).max(240),
  confidence: z.number().min(0).max(1),
});

/** Structured situation analysis returned by Gemini. */
export const IncidentAnalysisSchema = z.object({
  category: IncidentCategorySchema,
  summary: z.string().trim().min(1).max(400),
  risks: z.array(z.string().trim().min(1).max(160)).max(5),
  urgency: UrgencySchema,
  evidenceQuotes: z.array(z.string().trim().min(1).max(180)).max(5),
  unknowns: z.array(z.string().trim().min(1).max(160)).max(5),
  followUpQuestions: z.array(z.string().trim().min(1).max(160)).max(4),
  recommendedResourceTypes: z.array(ResourceTypeSchema).max(5),
  language: LanguageSchema,
});

/** Validated incident analysis type. */
export type IncidentAnalysis = z.infer<typeof IncidentAnalysisSchema>;

/** Prioritised action plan returned alongside the analysis. */
export const ActionPlanSchema = z.object({
  immediateActions: z.array(z.string().trim().min(1).max(160)).min(1).max(5),
  nextSteps: z.array(z.string().trim().min(1).max(160)).max(5),
  doNot: z.array(z.string().trim().min(1).max(160)).max(5),
  escalationTriggers: z.array(z.string().trim().min(1).max(160)).max(4),
});

/** Validated action plan type. */
export type ActionPlan = z.infer<typeof ActionPlanSchema>;

/** Combined payload expected from the single Gemini JSON call. */
export const GeminiAnalysisPayloadSchema = z.object({
  analysis: IncidentAnalysisSchema,
  actionPlan: ActionPlanSchema,
});

/** Validated Gemini JSON payload. */
export type GeminiAnalysisPayload = z.infer<typeof GeminiAnalysisPayloadSchema>;

/** Enveloped API success response with mandatory trust and safety metadata. */
export const AnalyzeSuccessResponseSchema = z.object({
  sourceMode: z.literal('ai_unverified'),
  verificationLabel: z.literal('AI-generated, unverified'),
  disclaimer: z.literal('If anyone is in immediate danger, call emergency services first.'),
  analysis: IncidentAnalysisSchema,
  actionPlan: ActionPlanSchema,
});

/** API success response type. */
export type AnalyzeSuccessResponse = z.infer<typeof AnalyzeSuccessResponseSchema>;

/** Safe API error response shape (never leaks raw upstream errors). */
export interface AnalyzeErrorResponse {
  error: {
    code:
      | 'BAD_REQUEST'
      | 'UNAUTHORIZED'
      | 'MODEL_UNAVAILABLE'
      | 'RATE_LIMITED'
      | 'BAD_AI_OUTPUT'
      | 'TIMEOUT';
    message: string;
    fallbackSuggested: boolean;
  };
}
