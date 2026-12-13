import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../../src/App.js';
import type { AnalyzeSuccessResponse } from '../../src/schemas/analysisResult.js';
import { buildIncidentReport } from '../../src/services/reportBuilder.js';
import { deleteAllDeviceData, saveLocalReport } from '../../src/services/storageIdb.js';

const AI_RESPONSE: AnalyzeSuccessResponse = {
  sourceMode: 'ai_unverified',
  verificationLabel: 'AI-generated, unverified',
  disclaimer: 'If anyone is in immediate danger, call emergency services first.',
  analysis: {
    category: 'fire',
    summary: 'Heavy smoke in stairwell.',
    risks: ['Smoke inhalation'],
    urgency: { level: 'critical', reasoning: 'Smoke blocking exit.', confidence: 0.91 },
    evidenceQuotes: ['Smoke in stairwell'],
    unknowns: ['Exact floor'],
    followUpQuestions: ['Is anyone trapped?'],
    recommendedResourceTypes: ['emergency_112', 'fire_service'],
    language: 'en',
  },
  actionPlan: {
    immediateActions: ['Call 112 now', 'Exit by stairs'],
    nextSteps: ['Alert neighbours'],
    doNot: ['Do not use lift'],
    escalationTriggers: ['Visible flames'],
  },
};

describe('App orchestration & main bootstrap', () => {
  beforeEach(async () => {
    await deleteAllDeviceData();
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    window.localStorage.clear();
    await deleteAllDeviceData();
  });

  it('runs AI analysis, toggles checklist, runs 1 follow-up, and saves report', async () => {
    const fetchMock = vi.fn().mockImplementation(
      async () =>
        new Response(JSON.stringify(AI_RESPONSE), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
    );
    vi.stubGlobal('fetch', fetchMock);

    render(<App />);

    fireEvent.change(screen.getByLabelText(/what is happening/i), {
      target: { value: 'Smoke in stairwell' },
    });
    fireEvent.change(screen.getByLabelText(/area, town, or landmark/i), {
      target: { value: 'Vadodara' },
    });
    fireEvent.click(screen.getByRole('button', { name: /analyze report/i }));

    await screen.findByRole('heading', { name: /situation analysis results/i });

    const firstStep = screen.getByRole('checkbox', { name: /call 112 now/i });
    fireEvent.click(firstStep);
    expect(firstStep).toBeChecked();

    fireEvent.change(screen.getByLabelText(/is anyone trapped/i), {
      target: { value: '2 people on floor 3' },
    });
    fireEvent.click(screen.getByRole('button', { name: /update analysis with answers/i }));
    await screen.findByText(/follow-up update already used/i);
    expect(fetchMock).toHaveBeenCalledTimes(2);

    const saveBtn = await screen.findByRole('button', { name: /save to this device/i });
    fireEvent.click(saveBtn);
    await screen.findByText(/saved to report history on this device/i);
  });

  it('loads saved reports, reopens one into results view, and deletes all data', async () => {
    const seeded = buildIncidentReport({
      input: {
        text: 'Smoke in stairwell',
        images: [],
        uiLanguage: 'en',
        responseLanguage: 'en',
        location: { placeName: 'Vadodara' },
      },
      analysis: AI_RESPONSE.analysis,
      actionPlan: AI_RESPONSE.actionPlan,
      actionsTaken: ['Call 112 now'],
      resourcesContacted: ['112'],
      language: 'en',
    });
    await saveLocalReport(seeded);

    render(<App />);

    const openBtn = await screen.findByRole('button', { name: /open report/i });
    fireEvent.click(openBtn);
    await screen.findByRole('heading', { name: /situation analysis results/i });

    fireEvent.click(screen.getByRole('button', { name: /delete all my data/i }));
    await waitFor(() =>
      expect(screen.queryByRole('heading', { name: /saved reports/i })).not.toBeInTheDocument(),
    );
  });

  it('mounts cleanly via src/main.tsx when #root exists', async () => {
    const root = document.createElement('div');
    root.id = 'root';
    document.body.appendChild(root);

    await import('../../src/main.js');
    await waitFor(() => expect(root.innerHTML).not.toBe(''));

    root.remove();
  });
});
