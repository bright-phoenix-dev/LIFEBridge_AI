import { describe, expect, it, vi } from 'vitest';
import type { IncidentInput } from '../../src/schemas/incidentInput.js';
import {
  analyzeWithGemini,
  buildGenerationConfig,
  DEFAULT_GEMINI_TIMEOUT_MS,
  FUNCTION_MAX_DURATION_SEC,
  resolveGeminiTimeoutMs,
  TIMEOUT_HEADROOM_MS,
} from '../../src/server/geminiService.js';
import { DEFAULT_GEMINI_MODEL, resolveGeminiModel } from '../../src/server/modelConfig.js';

const SAMPLE_INPUT: IncidentInput = {
  text: 'Water rising near the railway underpass.',
  images: [],
  uiLanguage: 'en',
  responseLanguage: 'en',
};

const VALID_GEMINI_JSON = JSON.stringify({
  analysis: {
    category: 'flood',
    summary: 'Water rising near the railway underpass.',
    risks: ['Fast-moving floodwater'],
    urgency: {
      level: 'high',
      reasoning: 'Water is rising near a traffic underpass.',
      confidence: 0.88,
    },
    evidenceQuotes: ['Water rising near the railway underpass.'],
    unknowns: ['Exact water depth'],
    followUpQuestions: ['Is anyone trapped?'],
    recommendedResourceTypes: ['emergency_112', 'disaster_management'],
    language: 'en',
  },
  actionPlan: {
    immediateActions: ['Move to higher ground'],
    nextSteps: ['Monitor official advisories'],
    doNot: ['Do not walk through moving water'],
    escalationTriggers: ['Water enters vehicles or homes'],
  },
});

function makeMockFetch(): {
  fetchMock: typeof fetch;
  getSentBody: () => { generationConfig?: Record<string, unknown> };
  getSentUrl: () => string;
} {
  let sentBody: { generationConfig?: Record<string, unknown> } = {};
  let sentUrl = '';
  const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    sentUrl = String(input);
    sentBody = JSON.parse(String(init?.body ?? '{}')) as {
      generationConfig?: Record<string, unknown>;
    };
    return new Response(
      JSON.stringify({
        candidates: [{ content: { parts: [{ text: VALID_GEMINI_JSON }] }, finishReason: 'STOP' }],
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } },
    );
  }) as unknown as typeof fetch;

  return {
    fetchMock,
    getSentBody: () => sentBody,
    getSentUrl: () => sentUrl,
  };
}

describe('modelConfig & geminiService thinkingConfig branches', () => {
  it('defaults to DEFAULT_GEMINI_MODEL and allows GEMINI_MODEL env override', () => {
    expect(DEFAULT_GEMINI_MODEL).toBe('gemini-3.1-flash-lite');
    expect(resolveGeminiModel({})).toBe(DEFAULT_GEMINI_MODEL);
    expect(resolveGeminiModel({ GEMINI_MODEL: '   ' })).toBe(DEFAULT_GEMINI_MODEL);
    expect(resolveGeminiModel({ GEMINI_MODEL: 'gemini-3.1-pro' })).toBe('gemini-3.1-pro');
  });

  it('sets thinkingConfig.thinkingLevel = "minimal" for gemini-3.x models', async () => {
    expect(buildGenerationConfig(DEFAULT_GEMINI_MODEL).thinkingConfig).toEqual({
      thinkingLevel: 'minimal',
    });

    const { fetchMock, getSentBody, getSentUrl } = makeMockFetch();
    await analyzeWithGemini(SAMPLE_INPUT, {
      apiKey: ['test', 'key', Date.now().toString(36)].join('-'),
      model: DEFAULT_GEMINI_MODEL,
      fetchImpl: fetchMock,
    });

    expect(getSentUrl()).toContain(encodeURIComponent(DEFAULT_GEMINI_MODEL));
    expect(getSentBody().generationConfig?.thinkingConfig).toEqual({
      thinkingLevel: 'minimal',
    });
  });

  it('sets thinkingConfig.thinkingBudget = 0 for gemini-2.5 models', async () => {
    const model = ['gemini', '2.5', 'flash'].join('-');
    expect(buildGenerationConfig(model).thinkingConfig).toEqual({
      thinkingBudget: 0,
    });

    const { fetchMock, getSentBody } = makeMockFetch();
    await analyzeWithGemini(SAMPLE_INPUT, {
      apiKey: ['test', 'key', Date.now().toString(36)].join('-'),
      model,
      fetchImpl: fetchMock,
    });

    expect(getSentBody().generationConfig?.thinkingConfig).toEqual({
      thinkingBudget: 0,
    });
  });

  it('omits thinkingConfig completely for unknown model families', async () => {
    const unknownModel = 'custom-unknown-family';
    const cfg = buildGenerationConfig(unknownModel);
    expect('thinkingConfig' in cfg).toBe(false);

    const { fetchMock, getSentBody } = makeMockFetch();
    await analyzeWithGemini(SAMPLE_INPUT, {
      apiKey: ['test', 'key', Date.now().toString(36)].join('-'),
      model: unknownModel,
      fetchImpl: fetchMock,
    });

    expect(getSentBody().generationConfig).toBeDefined();
    expect('thinkingConfig' in (getSentBody().generationConfig ?? {})).toBe(false);
  });

  it('keeps default timeout >= 4s below maxDuration and clamps GEMINI_TIMEOUT_MS', () => {
    const maxMs = FUNCTION_MAX_DURATION_SEC * 1000;
    expect(DEFAULT_GEMINI_TIMEOUT_MS).toBeLessThanOrEqual(maxMs - TIMEOUT_HEADROOM_MS);
    expect(resolveGeminiTimeoutMs({})).toBe(DEFAULT_GEMINI_TIMEOUT_MS);
    expect(resolveGeminiTimeoutMs({ GEMINI_TIMEOUT_MS: '15000' })).toBe(15_000);
    expect(resolveGeminiTimeoutMs({ GEMINI_TIMEOUT_MS: '24000' })).toBe(
      maxMs - TIMEOUT_HEADROOM_MS,
    );
    expect(resolveGeminiTimeoutMs({ GEMINI_TIMEOUT_MS: 'not-a-number' })).toBe(
      DEFAULT_GEMINI_TIMEOUT_MS,
    );
  });
});
