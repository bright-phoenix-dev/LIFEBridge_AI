import { handleAnalyzeRequest, type HandlerResponse } from '../api/analyze.js';
import type { AnalyzeSuccessResponse } from '../src/schemas/analysisResult.js';
import { resolveGeminiModel } from '../src/server/modelConfig.js';
import { SlidingWindowRateLimiter } from '../src/server/rateLimiter.js';
import { evaluateGoldenRules } from '../tests/golden/evaluator.js';
import { GOLDEN_SCENARIOS } from '../tests/golden/scenarios.js';

const TARGET_IDS = ['flood-children-en', 'voice-transcript-hi'] as const;

async function runSmoke(): Promise<void> {
  const apiKey = process.env.GEMINI_API_KEY;
  const model = resolveGeminiModel();

  if (!apiKey) {
    console.error('Missing GEMINI_API_KEY in environment. Aborting.');
    process.exit(1);
  }

  const limiter = new SlidingWindowRateLimiter({ maxPerIp: 5, maxGlobal: 5 });
  let realCallCount = 0;

  for (const id of TARGET_IDS) {
    if (realCallCount >= 2) break;
    const scenario = GOLDEN_SCENARIOS.find((s) => s.id === id);
    if (!scenario) throw new Error(`Scenario ${id} not found`);

    console.log(`\n=== REAL GEMINI CALL ${realCallCount + 1}/2: ${scenario.id} ===`);
    console.log('Model:', model);
    console.log('Request Sent (no API key):', JSON.stringify(scenario.input, null, 2));

    let statusCode = 0;
    let responseBody: unknown = null;
    const res: HandlerResponse = {
      status(code: number) {
        statusCode = code;
        return res;
      },
      setHeader() {
        // Logged separately if needed
      },
      json(payload: unknown) {
        responseBody = payload;
      },
    };

    realCallCount += 1;
    await handleAnalyzeRequest(
      { method: 'POST', headers: { 'x-forwarded-for': '127.0.0.1' }, body: scenario.input },
      res,
      { rateLimiter: limiter, env: { GEMINI_API_KEY: apiKey, GEMINI_MODEL: model } },
    );

    console.log('HTTP Status:', statusCode);
    console.log('Response Returned:', JSON.stringify(responseBody, null, 2));

    if (statusCode === 200) {
      const violations = evaluateGoldenRules(
        responseBody as AnalyzeSuccessResponse,
        scenario.rules,
      );
      console.log('Rule Violations:', violations.length === 0 ? 'NONE (PASS)' : violations);
      if (violations.length > 0) process.exitCode = 1;
    } else {
      console.error('Non-200 status received; check safe error mapping.');
      process.exitCode = 1;
    }
  }
}

void runSmoke();
