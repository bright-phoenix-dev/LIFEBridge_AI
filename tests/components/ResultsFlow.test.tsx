import { fireEvent, render, screen } from '@testing-library/react';
import { axe } from 'vitest-axe';
import { describe, expect, it, vi } from 'vitest';
import { AnalysisResultsView } from '../../src/components/AnalysisResultsView.js';
import { ReportExportPanel } from '../../src/components/ReportExportPanel.js';
import { ResultsSkeleton } from '../../src/components/ResultsSkeleton.js';
import { SavedReportsList } from '../../src/components/SavedReportsList.js';
import { I18nProvider } from '../../src/i18n/index.js';
import type { AnalyzeSuccessResponse } from '../../src/schemas/analysisResult.js';
import { buildIncidentReport } from '../../src/services/reportBuilder.js';

const MOCK_RESULT: AnalyzeSuccessResponse = {
  sourceMode: 'ai_unverified',
  verificationLabel: 'AI-generated, unverified',
  disclaimer: 'If anyone is in immediate danger, call emergency services first.',
  analysis: {
    category: 'fire',
    summary: 'Heavy smoke seen in ground-floor stairwell.',
    risks: ['Smoke inhalation'],
    urgency: {
      level: 'critical',
      reasoning: 'Active smoke blocking exit.',
      confidence: 0.92,
    },
    evidenceQuotes: ['Heavy smoke in stairwell'],
    unknowns: ['Exact floor of fire'],
    followUpQuestions: ['Is anyone trapped inside?'],
    recommendedResourceTypes: ['emergency_112', 'fire_service'],
    language: 'en',
  },
  actionPlan: {
    immediateActions: ['Call 112 now', 'Exit away from smoke'],
    nextSteps: ['Alert neighbours'],
    doNot: ['Do not use the lift'],
    escalationTriggers: ['Visible flames'],
  },
};

describe('Results flow, focus, follow-up, and axe light/dark', () => {
  it('moves focus to results heading, enforces section order, and allows one follow-up submit', () => {
    const onFollowUp = vi.fn();
    const { container } = render(
      <I18nProvider>
        <AnalysisResultsView
          result={MOCK_RESULT}
          checkedActions={[]}
          onToggleAction={vi.fn()}
          hasUsedFollowUp={false}
          onSubmitFollowUp={onFollowUp}
        />
      </I18nProvider>,
    );

    const heading = screen.getByRole('heading', { name: /situation analysis results/i });
    expect(document.activeElement).toBe(heading);

    const html = container.textContent ?? '';
    expect(html.indexOf('Call 112 now')).toBeLessThan(html.indexOf('CRITICAL URGENCY'));
    expect(html.indexOf('CRITICAL URGENCY')).toBeLessThan(html.indexOf('AI-generated, unverified'));
    expect(html.indexOf('AI-generated, unverified')).toBeLessThan(
      html.indexOf('Situation summary'),
    );
    expect(html.indexOf('Step-by-step action plan')).toBeLessThan(
      html.indexOf('Emergency & Support Contacts'),
    );

    fireEvent.change(screen.getByLabelText(/is anyone trapped inside/i), {
      target: { value: '2 people on floor 3' },
    });
    fireEvent.click(screen.getByRole('button', { name: /update analysis/i }));
    expect(onFollowUp).toHaveBeenCalledWith({
      'Is anyone trapped inside?': '2 people on floor 3',
    });
  });

  it('passes axe checks in light and dark mode across results, report, history, and skeleton', async () => {
    const report = buildIncidentReport({
      input: { text: 'Smoke', images: [], uiLanguage: 'en', responseLanguage: 'en' },
      analysis: MOCK_RESULT.analysis,
      actionPlan: MOCK_RESULT.actionPlan,
      actionsTaken: ['Call 112 now'],
      resourcesContacted: ['112'],
      language: 'en',
    });

    for (const theme of ['light', 'dark'] as const) {
      if (theme === 'dark') document.documentElement.setAttribute('data-theme', 'dark');
      else document.documentElement.removeAttribute('data-theme');

      const view = render(
        <I18nProvider>
          <main>
            <h1>Sahayak</h1>
            <ResultsSkeleton />
            <AnalysisResultsView
              result={MOCK_RESULT}
              checkedActions={['Call 112 now']}
              onToggleAction={vi.fn()}
              hasUsedFollowUp={true}
              onSubmitFollowUp={vi.fn()}
            />
            <ReportExportPanel report={report} onSaveToHistory={vi.fn()} />
            <SavedReportsList reports={[report]} onSelectReport={vi.fn()} onDeleteAll={vi.fn()} />
          </main>
        </I18nProvider>,
      );

      expect(await axe(view.container)).toHaveNoViolations();
      view.unmount();
    }
    document.documentElement.removeAttribute('data-theme');
  });
});
