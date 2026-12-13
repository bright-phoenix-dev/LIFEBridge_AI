import { describe, expect, it } from 'vitest';
import { sanitizeAndValidateOutput, stripPhoneNumbers } from '../../src/server/outputSanitizer.js';

describe('outputSanitizer phone stripping & safe number preservation', () => {
  it('strips Indian mobile, toll-free, international, and unverified dial shortcodes', () => {
    const dirty = 'Call +91 98765 43210, 9876543210, 1800-123-4567, +1-800-555-1234, or dial 1930.';
    const cleaned = stripPhoneNumbers(dirty);
    expect(cleaned).not.toContain('98765');
    expect(cleaned).not.toContain('1800');
    expect(cleaned).not.toContain('555-1234');
    expect(cleaned).not.toContain('1930');
    expect(cleaned).toContain('[use verified directory]');
  });

  it('preserves 112, 108, 100, 101, 102, Call 112 now, times, dates, and water-depth measurements', () => {
    const safeText =
      'Call 112 now. Reference codes 112, 108, 100, 101, 102 noted at 14:30 (9:15 AM) on 2026-12-13 (13/12/2026). Water depth is 1.5 meters (100 cm / 108 mm / 4 feet).';
    const cleaned = stripPhoneNumbers(safeText);
    expect(cleaned).toBe(safeText);
  });

  it('preserves measurements, dates, and times inside full Gemini payload validation', () => {
    const payload = sanitizeAndValidateOutput({
      analysis: {
        category: 'flood',
        summary: 'Water depth reached 1.5 meters on 2026-12-13 at 14:30.',
        risks: ['Water depth above 100 cm'],
        urgency: {
          level: 'high',
          reasoning: 'Levels rose 108 mm since 09:00.',
          confidence: 0.85,
        },
        evidenceQuotes: ['Water depth is 4 feet on 13/12/2026'],
        unknowns: ['Exact number of residents'],
        followUpQuestions: ['Is water still rising?'],
        recommendedResourceTypes: ['emergency_112', 'disaster_management'],
        language: 'en',
      },
      actionPlan: {
        immediateActions: ['Call 112 now', 'Move above 2 meters elevation'],
        nextSteps: ['Monitor updates'],
        doNot: ['Do not walk through 100 cm water'],
        escalationTriggers: ['Depth exceeds 108 cm'],
      },
    });

    expect(payload.analysis.summary).toContain('1.5 meters');
    expect(payload.analysis.summary).toContain('2026-12-13');
    expect(payload.analysis.summary).toContain('14:30');
    expect(payload.analysis.risks[0]).toContain('100 cm');
    expect(payload.analysis.urgency.reasoning).toContain('108 mm');
    expect(payload.actionPlan.immediateActions[0]).toBe('Call 112 now');
  });
});
