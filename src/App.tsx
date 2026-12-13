import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { AnalysisResultsView } from './components/AnalysisResultsView.js';
import { DeterministicFallback } from './components/DeterministicFallback.js';
import { ResultsSkeleton } from './components/ResultsSkeleton.js';
import { SmartInputForm } from './components/SmartInputForm.js';
import { I18nProvider, useI18n } from './i18n/index.js';
import type { AnalyzeSuccessResponse } from './schemas/analysisResult.js';
import type { IncidentInput } from './schemas/incidentInput.js';
import type { IncidentReport } from './schemas/incidentReport.js';
import { AnalysisClient, type AnalysisClientResult } from './services/analysisClient.js';
import { buildIncidentReport } from './services/reportBuilder.js';
import { deleteAllDeviceData, listLocalReports, saveLocalReport } from './services/storageIdb.js';

const ReportExportPanel = lazy(() =>
  import('./components/ReportExportPanel.js').then((m) => ({ default: m.ReportExportPanel })),
);
const SavedReportsList = lazy(() =>
  import('./components/SavedReportsList.js').then((m) => ({ default: m.SavedReportsList })),
);

const GUIDE_TOGGLE_LABEL = {
  en: { open: 'Offline / Quick Guide (No AI)', close: 'Hide Offline Quick Guide' },
  hi: { open: 'ऑफ़लाइन त्वरित गाइड (बिना AI)', close: 'ऑफ़लाइन गाइड बंद करें' },
} as const;

function SahayakShell() {
  const { language, t } = useI18n();
  const client = useMemo(() => new AnalysisClient(), []);

  const [lastInput, setLastInput] = useState<IncidentInput | null>(null);
  const [outcome, setOutcome] = useState<AnalysisClientResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isReRunning, setIsReRunning] = useState(false);
  const [hasUsedFollowUp, setHasUsedFollowUp] = useState(false);
  const [checkedActions, setCheckedActions] = useState<string[]>([]);
  const [savedReports, setSavedReports] = useState<IncidentReport[]>([]);
  const [manualOfflineOpen, setManualOfflineOpen] = useState(false);

  useEffect(() => {
    void listLocalReports().then(setSavedReports);
  }, []);

  const handleAnalyze = async (input: IncidentInput) => {
    setIsLoading(true);
    setManualOfflineOpen(false);
    setLastInput(input);
    setCheckedActions([]);
    setHasUsedFollowUp(false);
    try {
      setOutcome(await client.analyze(input));
    } finally {
      setIsLoading(false);
    }
  };

  const handleFollowUp = async (answers: Record<string, string>) => {
    if (!lastInput || hasUsedFollowUp) return;
    const extra = Object.entries(answers)
      .map(([q, a]) => `${q}: ${a}`)
      .join('\n');
    const updatedText = `${lastInput.text}\n\nFollow-up answers:\n${extra}`.trim().slice(0, 4000);
    setIsReRunning(true);
    try {
      const nextInput: IncidentInput = { ...lastInput, text: updatedText };
      const res = await client.analyze(nextInput);
      setLastInput(nextInput);
      setOutcome(res);
      setHasUsedFollowUp(true);
    } finally {
      setIsReRunning(false);
    }
  };

  const handleToggleAction = (step: string) => {
    setCheckedActions((prev) =>
      prev.includes(step) ? prev.filter((item) => item !== step) : [...prev, step],
    );
  };

  const activeReport: IncidentReport | null = useMemo(() => {
    if (!outcome || outcome.kind !== 'ai' || !lastInput) return null;
    return buildIncidentReport({
      input: lastInput,
      analysis: outcome.data.analysis,
      actionPlan: outcome.data.actionPlan,
      actionsTaken: checkedActions,
      resourcesContacted: [],
      language,
    });
  }, [outcome, lastInput, checkedActions, language]);

  const handleSaveHistory = async (report: IncidentReport) => {
    await saveLocalReport(report);
    setSavedReports(await listLocalReports());
  };

  const handleDeleteAll = async () => {
    await deleteAllDeviceData();
    setSavedReports([]);
  };

  const handleSelectSaved = (report: IncidentReport) => {
    const restored: AnalyzeSuccessResponse = {
      sourceMode: 'ai_unverified',
      verificationLabel: 'AI-generated, unverified',
      disclaimer: 'If anyone is in immediate danger, call emergency services first.',
      analysis: report.analysis,
      actionPlan: report.actionPlan,
    };
    setManualOfflineOpen(false);
    setLastInput({
      text: report.what,
      images: [],
      uiLanguage: report.language,
      responseLanguage: report.language,
      location: report.where ? { placeName: report.where } : undefined,
    });
    setCheckedActions(report.actionsTaken);
    setHasUsedFollowUp(true);
    setOutcome({ kind: 'ai', data: restored, fromCache: true });
  };

  const showOfflineGuide = manualOfflineOpen || (!isLoading && outcome?.kind === 'fallback');

  return (
    <div className="app-shell">
      <nav className="container no-print" aria-label="Quick guide navigation">
        <button
          type="button"
          className="btn btn-secondary"
          aria-expanded={showOfflineGuide}
          onClick={() => setManualOfflineOpen((prev) => !prev)}
        >
          {showOfflineGuide
            ? GUIDE_TOGGLE_LABEL[language].close
            : GUIDE_TOGGLE_LABEL[language].open}
        </button>
      </nav>

      <SmartInputForm onSubmitReport={handleAnalyze} isSubmitting={isLoading} />

      {isLoading && (
        <section className="container" aria-label={t.submitting}>
          <ResultsSkeleton />
        </section>
      )}

      {!isLoading && outcome?.kind === 'ai' && !manualOfflineOpen && (
        <section className="container" aria-label="Analysis results">
          <AnalysisResultsView
            result={outcome.data}
            placeName={lastInput?.location?.placeName}
            checkedActions={checkedActions}
            onToggleAction={handleToggleAction}
            hasUsedFollowUp={hasUsedFollowUp}
            isReRunning={isReRunning}
            onSubmitFollowUp={handleFollowUp}
          />
          {activeReport && (
            <Suspense fallback={null}>
              <ReportExportPanel report={activeReport} onSaveToHistory={handleSaveHistory} />
            </Suspense>
          )}
        </section>
      )}

      {showOfflineGuide && (
        <section className="container" aria-label="Offline safety checklist">
          <DeterministicFallback
            key={outcome?.kind === 'fallback' ? `fb-${outcome.suggestedCategory}` : 'manual'}
            initialCategory={
              outcome?.kind === 'fallback' ? outcome.suggestedCategory : 'public_safety'
            }
            reasonMessage={outcome?.kind === 'fallback' ? outcome.reasonMessage : undefined}
            placeName={lastInput?.location?.placeName}
          />
        </section>
      )}

      {savedReports.length > 0 && (
        <section className="container" aria-label="Saved report history">
          <Suspense fallback={null}>
            <SavedReportsList
              reports={savedReports}
              onSelectReport={handleSelectSaved}
              onDeleteAll={handleDeleteAll}
            />
          </Suspense>
        </section>
      )}
    </div>
  );
}

/** Root Sahayak application wrapped with bilingual English/Hindi context. */
export function App() {
  return (
    <I18nProvider>
      <SahayakShell />
    </I18nProvider>
  );
}
