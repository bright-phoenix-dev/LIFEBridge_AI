import { z } from 'zod';
import { ActionPlanSchema, IncidentAnalysisSchema } from './analysisResult.js';
import { LanguageSchema } from './incidentInput.js';

/** Structured, shareable incident report stored locally on this device only. */
export const IncidentReportSchema = z.object({
  id: z.string().min(1).max(64),
  createdAt: z.string().datetime(),
  language: LanguageSchema,
  sourceMode: z.enum(['ai_unverified', 'deterministic_fallback']),
  who: z.string().trim().max(160),
  what: z.string().trim().min(1).max(500),
  where: z.string().trim().max(160),
  when: z.string().trim().min(1).max(80),
  analysis: IncidentAnalysisSchema,
  actionPlan: ActionPlanSchema,
  actionsTaken: z.array(z.string().trim().min(1).max(160)).max(20),
  resourcesContacted: z.array(z.string().trim().min(1).max(120)).max(20),
  footerNotice: z.string().trim().min(1).max(240),
});

/** Validated shareable incident report type. */
export type IncidentReport = z.infer<typeof IncidentReportSchema>;
