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
});
