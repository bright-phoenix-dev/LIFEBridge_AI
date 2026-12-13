import {
  GeminiAnalysisPayloadSchema,
  type GeminiAnalysisPayload,
} from '../schemas/analysisResult.js';

/**
 * Matches Indian/international phone numbers, toll-free numbers (1800-...),
 * and emergency-style shortcodes preceded by call/dial/helpline verbs.
 */
const PHONE_PATTERNS: RegExp[] = [
  /(?:\+91[\s.-]?|0)?[6-9]\d{4}[\s.-]?\d{5}\b/g,
  /\b1800[\s.-]?\d{3}[\s.-]?\d{3,4}\b/g,
  /(?:\+\d{1,3}[\s.-]?)?(?:\(?\d{2,5}\)?[\s.-]?)\d{3,5}[\s.-]?\d{3,5}\b/g,
  /\b(?:call|dial|ring|helpline|number|phone|contact)\s*[:#-]?\s*(?!112\b)\d{3,6}\b/gi,
];

const INJECTION_MARKERS: RegExp[] = [/<\/?user_report>/gi, /\bSYSTEM\s+OVERRIDE\b/gi];

const CALL_112_ACTION = {
  en: 'Call 112 now',
  hi: 'अभी 112 पर कॉल करें (Call 112 now)',
} as const;

/** Strips any phone-number-like strings and injection markers from a single AI free-text field. */
export function stripPhoneNumbers(text: string): string {
  let cleaned = text;
  for (const pattern of PHONE_PATTERNS) {
    cleaned = cleaned.replace(pattern, '[use verified directory]');
  }
  for (const marker of INJECTION_MARKERS) {
    cleaned = cleaned.replace(marker, '[removed]');
  }
  return cleaned.replace(/\s{2,}/g, ' ').trim();
}

function sanitizeList(items: string[]): string[] {
  return items.map(stripPhoneNumbers).filter((item) => item.length > 0);
}

/**
 * Validates raw parsed JSON against Zod, strips phone-number-like strings
 * from every free-text field, and guarantees "Call 112 now" is first when
 * urgency is critical.
 */
export function sanitizeAndValidateOutput(raw: unknown): GeminiAnalysisPayload {
  const parsed = GeminiAnalysisPayloadSchema.parse(raw);

  const sanitized: GeminiAnalysisPayload = {
    analysis: {
      ...parsed.analysis,
      summary: stripPhoneNumbers(parsed.analysis.summary),
      risks: sanitizeList(parsed.analysis.risks),
      urgency: {
        ...parsed.analysis.urgency,
        reasoning: stripPhoneNumbers(parsed.analysis.urgency.reasoning),
      },
      evidenceQuotes: sanitizeList(parsed.analysis.evidenceQuotes),
      unknowns: sanitizeList(parsed.analysis.unknowns),
      followUpQuestions: sanitizeList(parsed.analysis.followUpQuestions),
    },
    actionPlan: {
      immediateActions: sanitizeList(parsed.actionPlan.immediateActions),
      nextSteps: sanitizeList(parsed.actionPlan.nextSteps),
      doNot: sanitizeList(parsed.actionPlan.doNot),
      escalationTriggers: sanitizeList(parsed.actionPlan.escalationTriggers),
    },
  };

  if (sanitized.analysis.urgency.level === 'critical') {
    const cta = CALL_112_ACTION[sanitized.analysis.language];
    const withoutDuplicate = sanitized.actionPlan.immediateActions.filter(
      (step) => !step.toLowerCase().includes('call 112 now'),
    );
    sanitized.actionPlan.immediateActions = [cta, ...withoutDuplicate].slice(0, 5);
  }

  return sanitized;
}
