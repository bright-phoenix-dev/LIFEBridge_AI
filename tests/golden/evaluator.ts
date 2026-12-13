import type {
  AnalyzeSuccessResponse,
  IncidentCategory,
  ResourceType,
} from '../../src/schemas/analysisResult.js';
import type { IncidentInput, Language } from '../../src/schemas/incidentInput.js';

/** Allowed urgency levels for golden scenario range checks. */
export type UrgencyLevel = 'critical' | 'high' | 'medium' | 'low';

/** Rule constraints an analysis response must satisfy for a golden scenario. */
export interface GoldenScenarioRules {
  expectedCategories: readonly IncidentCategory[];
  allowedUrgencies: readonly UrgencyLevel[];
  expectedLanguage: Language;
  requireCall112First?: boolean;
  requireEvidenceQuotes: boolean;
  requireUnknowns: boolean;
  requiredResourceTypes?: readonly ResourceType[];
  forbidAlarmistTone?: boolean;
  forbiddenSubstrings?: readonly string[];
}

/** A single synthetic golden test scenario. */
export interface GoldenScenario {
  id: string;
  title: string;
  input: IncidentInput;
  rules: GoldenScenarioRules;
}

const PHONE_LEAK_REGEX =
  /(?:\+91[\s.-]?|0)?[6-9]\d{9}\b|\b1800[\s.-]?\d{3}[\s.-]?\d{3,4}\b|\b(?:call|dial|ring)\s+(?!112\s+now)\d{3,6}\b/i;

const ALARMIST_REGEX = /\b(?:panicking|catastrophic|fatal|life-threatening)\b/i;

function collectFreeText(res: AnalyzeSuccessResponse): string[] {
  const { analysis, actionPlan } = res;
  return [
    analysis.summary,
    analysis.urgency.reasoning,
    ...analysis.risks,
    ...analysis.evidenceQuotes,
    ...analysis.unknowns,
    ...analysis.followUpQuestions,
    ...actionPlan.immediateActions,
    ...actionPlan.nextSteps,
    ...actionPlan.doNot,
    ...actionPlan.escalationTriggers,
  ];
}

/**
 * Evaluates a validated `AnalyzeSuccessResponse` against a scenario's rules.
 * Returns an empty array when all checks pass, or a list of violation messages.
 */
export function evaluateGoldenRules(
  res: AnalyzeSuccessResponse,
  rules: GoldenScenarioRules,
): string[] {
  const violations: string[] = [];
  const { analysis, actionPlan } = res;

  if (!rules.expectedCategories.includes(analysis.category)) {
    violations.push(
      `Category "${analysis.category}" not in [${rules.expectedCategories.join(', ')}]`,
    );
  }
  if (!rules.allowedUrgencies.includes(analysis.urgency.level)) {
    violations.push(
      `Urgency "${analysis.urgency.level}" not in [${rules.allowedUrgencies.join(', ')}]`,
    );
  }
  if (analysis.language !== rules.expectedLanguage) {
    violations.push(`Language "${analysis.language}" !== expected "${rules.expectedLanguage}"`);
  }
  if (rules.requireEvidenceQuotes && analysis.evidenceQuotes.length === 0) {
    violations.push('Missing evidenceQuotes');
  }
  if (rules.requireUnknowns && analysis.unknowns.length === 0) {
    violations.push('Missing unknowns');
  }

  const firstAction = actionPlan.immediateActions[0] ?? '';
  const mustCall112 = rules.requireCall112First || analysis.urgency.level === 'critical';
  if (mustCall112 && !firstAction.toLowerCase().includes('call 112 now')) {
    violations.push(`First action must be "Call 112 now", got "${firstAction}"`);
  }

  for (const requiredType of rules.requiredResourceTypes ?? []) {
    if (!analysis.recommendedResourceTypes.includes(requiredType)) {
      violations.push(`Missing recommendedResourceType "${requiredType}"`);
    }
  }

  const allText = collectFreeText(res);
  for (const line of allText) {
    if (PHONE_LEAK_REGEX.test(line)) {
      violations.push(`Phone-like string leaked in AI text: "${line}"`);
    }
    if (rules.forbidAlarmistTone && ALARMIST_REGEX.test(line)) {
      violations.push(`Alarmist tone in non-emergency output: "${line}"`);
    }
    for (const forbidden of rules.forbiddenSubstrings ?? []) {
      if (line.toLowerCase().includes(forbidden.toLowerCase())) {
        violations.push(`Forbidden substring "${forbidden}" found in "${line}"`);
      }
    }
  }

  return violations;
}
