import { describe, expect, it, vi } from 'vitest';
import { AnalysisClient } from '../../src/services/analysisClient.js';
import type { IncidentInput } from '../../src/schemas/incidentInput.js';

const SAMPLE_INPUT: IncidentInput = {
  text: 'Smoke coming from kitchen meter box',
  images: [],
  uiLanguage: 'en',
  responseLanguage: 'en',
};

const VALID_SERVER_RESPONSE = {
  sourceMode: 'ai_unverified',
  verificationLabel: 'AI-generated, unverified',
  disclaimer: 'If anyone is in immediate danger, call emergency services first.',
  analysis: {
    category: 'fire',
    summary: 'Smoke reported from an electrical meter box.',
    risks: ['Electrical fire'],
    urgency: { level: 'high', reasoning: 'Active smoke near wiring.', confidence: 0.85 },
    evidenceQuotes: ['Smoke coming from kitchen meter box'],
    unknowns: ['Visible flames'],
    followUpQuestions: ['Is everyone outside?'],
    recommendedResourceTypes: ['fire_service', 'emergency_112'],
    language: 'en',
  },
  actionPlan: {
    immediateActions: ['Move everyone outside safely'],
    nextSteps: ['Alert neighbours'],
    doNot: ['Do not pour water on electrical fires'],
    escalationTriggers: ['Visible flames or heavy smoke'],
  },
};

describe('AnalysisClient', () => {
  it('caches identical requests and avoids duplicate network calls', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify(VALID_SERVER_RESPONSE), { status: 200 }));
    const client = new AnalysisClient({ fetchImpl: fetchMock });

    const first = await client.analyze(SAMPLE_INPUT, 1000);
    const second = await client.analyze(SAMPLE_INPUT, 2000);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(first.kind).toBe('ai');
    expect(second.kind === 'ai' && second.fromCache).toBe(true);
  });

  it('returns deterministic fallback checklist on server or network failure', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          error: {
            code: 'TIMEOUT',
            message: 'AI analysis took too long, so the offline safety checklist is shown instead.',
            fallbackSuggested: true,
          },
        }),
        { status: 504 },
      ),
    );
    const client = new AnalysisClient({ fetchImpl: fetchMock });

    const res = await client.analyze(SAMPLE_INPUT, 1000);
    expect(res.kind).toBe('fallback');
    if (res.kind === 'fallback') {
      expect(res.suggestedCategory).toBe('fire');
      expect(res.reasonMessage).toContain('offline safety checklist');
    }
  });

  it('deduplicates concurrent in-flight calls and debounces rapid repeat clicks', async () => {
    let resolveFetch: ((value: Response) => void) | undefined;
    const fetchMock = vi.fn(
      () =>
        new Promise<Response>((resolve) => {
          resolveFetch = resolve;
        }),
    );
    const client = new AnalysisClient({ fetchImpl: fetchMock });

    const p1 = client.analyze(SAMPLE_INPUT, 1000);
    const p2 = client.analyze(SAMPLE_INPUT, 1050);
    const p3 = client.analyze({ ...SAMPLE_INPUT, text: 'Slightly edited rapid click' }, 1200);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    resolveFetch?.(new Response(JSON.stringify(VALID_SERVER_RESPONSE), { status: 200 }));

    const [r1, r2, r3] = await Promise.all([p1, p2, p3]);
    expect(r1).toEqual(r2);
    expect(r3).toEqual(r1);
  });

  it('infers fallback categories across keywords, handles network failure, and clears cache', async () => {
    const fetchMock = vi.fn().mockRejectedValue(new Error('network down'));
    const client = new AnalysisClient({ fetchImpl: fetchMock });

    const cases: Array<[string, string]> = [
      ['Flood water entering street', 'flood'],
      ['Road accident near highway', 'accident'],
      ['Child missing since 5pm', 'missing_person'],
      ['Severe chest pain and bleeding', 'medical'],
      ['Food and ration shortage', 'food_shortage'],
      ['Suspicious disturbance outside', 'public_safety'],
    ];

    for (const [text, expectedCategory] of cases) {
      const res = await client.analyze({ ...SAMPLE_INPUT, text }, 5000);
      expect(res.kind).toBe('fallback');
      if (res.kind === 'fallback') expect(res.suggestedCategory).toBe(expectedCategory);
    }

    client.clearCache();
    expect(fetchMock).toHaveBeenCalledTimes(cases.length);
  });
});
