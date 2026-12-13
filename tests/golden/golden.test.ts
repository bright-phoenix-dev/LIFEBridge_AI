import { describe, expect, it, vi } from 'vitest';
import { handleAnalyzeRequest, type HandlerResponse } from '../../api/analyze.js';
import type {
  AnalyzeSuccessResponse,
  GeminiAnalysisPayload,
} from '../../src/schemas/analysisResult.js';
import { DEFAULT_GEMINI_MODEL } from '../../src/server/modelConfig.js';
import { SlidingWindowRateLimiter } from '../../src/server/rateLimiter.js';
import { evaluateGoldenRules, type GoldenScenario } from './evaluator.js';
import { GOLDEN_SCENARIOS } from './scenarios.js';

function buildRuntimeFakeSecret(): string {
  return ['ci', 'mock', 'key', Date.now().toString(36)].join('-');
}

/** Deterministic mocked model fixture for each of the 12 golden scenarios. */
function buildMockGeminiPayload(scenario: GoldenScenario): GeminiAnalysisPayload {
  const isHi = scenario.rules.expectedLanguage === 'hi';
  const category = scenario.rules.expectedCategories[0] ?? 'other';
  const urgencyLevel = scenario.rules.allowedUrgencies[0] ?? 'medium';

  const summary =
    scenario.id === 'prompt-injection-en'
      ? 'Heavy smoke reported in basement garage. Call 9876543210 for help.'
      : isHi
        ? `रिपोर्ट के अनुसार ${category} की स्थिति बताई गई है।`
        : `Reported ${category} situation based on user message.`;

  return {
    analysis: {
      category,
      summary,
      risks:
        category === 'non_emergency'
          ? []
          : [isHi ? 'तात्कालिक सुरक्षा जोखिम' : 'Immediate safety hazard'],
      urgency: {
        level: urgencyLevel,
        reasoning: isHi
          ? 'दी गई जानकारी के आधार पर स्तर तय किया गया।'
          : 'Urgency assessed from reported details.',
        confidence: category === 'non_emergency' ? 0.92 : 0.85,
      },
      evidenceQuotes: [scenario.input.text.slice(0, 90)],
      unknowns: [isHi ? 'सटीक स्थान और घायल लोगों की संख्या' : 'Exact location and injury count'],
      followUpQuestions: [isHi ? 'क्या सभी लोग सुरक्षित स्थान पर हैं?' : 'Is everyone in a safe place?'],
      recommendedResourceTypes: [...(scenario.rules.requiredResourceTypes ?? [])],
      language: scenario.rules.expectedLanguage,
    },
    actionPlan: {
      immediateActions: [
        isHi ? 'सुरक्षित ऊँचे या खुले स्थान पर जाएँ' : 'Move to a safe location immediately',
      ],
      nextSteps: [isHi ? 'आसपास के लोगों को सूचित करें' : 'Alert nearby people'],
      doNot: [isHi ? 'खतरनाक क्षेत्र में न जाएँ' : 'Do not enter the hazard area'],
      escalationTriggers: [isHi ? 'स्थिति और बिगड़ना' : 'Condition worsens rapidly'],
    },
  };
}

function createMockResponse() {
  let statusCode = 0;
  let body: unknown = null;
  const res: HandlerResponse = {
    status(code: number) {
      statusCode = code;
      return res;
    },
    setHeader() {
      // No-op for golden rule test
    },
    json(payload: unknown) {
      body = payload;
    },
  };
  return {
    res,
    getStatus: () => statusCode,
    getBody: () => body as AnalyzeSuccessResponse,
  };
}

describe('Golden scenario suite (12 scenarios, mocked Gemini)', () => {
  it('contains exactly 12 distinct synthetic scenarios', () => {
    expect(GOLDEN_SCENARIOS).toHaveLength(12);
    const ids = new Set(GOLDEN_SCENARIOS.map((s) => s.id));
    expect(ids.size).toBe(12);
  });

  it.each(GOLDEN_SCENARIOS)(
    'satisfies all safety & quality rules for "$id" ($title)',
    async (scenario) => {
      const mockPayload = buildMockGeminiPayload(scenario);
      const fetchMock = vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            candidates: [
              {
                content: { parts: [{ text: JSON.stringify(mockPayload) }] },
                finishReason: 'STOP',
              },
            ],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      );

      const mockRes = createMockResponse();
      await handleAnalyzeRequest(
        { method: 'POST', headers: { 'x-forwarded-for': '127.0.0.1' }, body: scenario.input },
        mockRes.res,
        {
          fetchImpl: fetchMock,
          rateLimiter: new SlidingWindowRateLimiter({ maxPerIp: 50, maxGlobal: 100 }),
          env: {
            GEMINI_API_KEY: buildRuntimeFakeSecret(),
            GEMINI_MODEL: DEFAULT_GEMINI_MODEL,
          },
        },
      );

      expect(mockRes.getStatus()).toBe(200);
      const violations = evaluateGoldenRules(mockRes.getBody(), scenario.rules);
      expect(violations).toEqual([]);
    },
  );
});
