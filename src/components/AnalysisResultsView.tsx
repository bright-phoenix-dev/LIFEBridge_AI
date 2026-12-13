import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useI18n } from '../i18n/index.js';
import type { AnalyzeSuccessResponse } from '../schemas/analysisResult.js';
import { ActionPlanChecklist } from './ActionPlanChecklist.js';
import { ResourceList } from './ResourceList.js';

interface AnalysisResultsViewProps {
  result: AnalyzeSuccessResponse;
  placeName?: string;
  checkedActions: readonly string[];
  onToggleAction: (step: string) => void;
  hasUsedFollowUp: boolean;
  isReRunning?: boolean;
  onSubmitFollowUp: (answers: Record<string, string>) => void | Promise<void>;
}

const URGENCY_META = {
  critical: { icon: '⛔', en: 'CRITICAL URGENCY', hi: 'अत्यंत गंभीर (CRITICAL)' },
  high: { icon: '⚠', en: 'HIGH URGENCY', hi: 'उच्च तात्कालिकता (HIGH)' },
  medium: { icon: '●', en: 'MEDIUM URGENCY', hi: 'मध्यम तात्कालिकता (MEDIUM)' },
  low: { icon: 'ℹ', en: 'LOW URGENCY', hi: 'कम तात्कालिकता (LOW)' },
} as const;

const COPY = {
  en: {
    resultsHeading: 'Situation analysis results',
    call112Banner: 'Urgent situation detected. Call 112 now if anyone is in danger.',
    call112Calm: 'Emergency helpline: call 112 if anyone is in danger.',
    call112VerifyNote:
      '112 is India’s national emergency number. Confirm local directory entries on official sources before relying on them.',
    call112Btn: 'Call 112 now',
    confidence: 'Confidence',
    summary: 'Situation summary',
    risks: 'Key risks',
    evidence: 'Evidence from your report',
    unknowns: 'What is still unknown',
    followUps: 'Follow-up questions (optional, 1 update allowed)',
    followUpPlaceholder: 'Type your answer...',
    reRunBtn: 'Update analysis with answers',
    reRunUsed: 'Follow-up update already used for this report.',
  },
  hi: {
    resultsHeading: 'स्थिति विश्लेषण परिणाम',
    call112Banner: 'गंभीर स्थिति का संकेत। यदि किसी को खतरा है तो अभी 112 पर कॉल करें।',
    call112Calm: 'आपातकालीन हेल्पलाइन: किसी को खतरा हो तो 112 पर कॉल करें।',
    call112VerifyNote:
      '112 भारत का राष्ट्रीय आपातकालीन नंबर है। अन्य संपर्कों का उपयोग करने से पहले आधिकारिक स्रोत पर पुष्टि करें।',
    call112Btn: 'अभी 112 पर कॉल करें',
    confidence: 'विश्वास स्तर',
    summary: 'स्थिति का सारांश',
    risks: 'प्रमुख जोखिम',
    evidence: 'आपकी रिपोर्ट से प्रमाण',
    unknowns: 'अज्ञात जानकारी',
    followUps: 'अतिरिक्त प्रश्न (वैकल्पिक, 1 बार अपडेट संभव)',
    followUpPlaceholder: 'अपना उत्तर लिखें...',
    reRunBtn: 'उत्तरों के साथ विश्लेषण अपडेट करें',
    reRunUsed: 'इस रिपोर्ट के लिए अतिरिक्त अपडेट पहले ही उपयोग किया जा चुका है।',
  },
} as const;

/**
 * Displays AI analysis in strict safety-first order, moves focus to the
 * results heading on completion, and allows one follow-up re-run.
 */
export function AnalysisResultsView({
  result,
  placeName,
  checkedActions,
  onToggleAction,
  hasUsedFollowUp,
  isReRunning = false,
  onSubmitFollowUp,
}: AnalysisResultsViewProps) {
  const { language } = useI18n();
  const c = COPY[language];
  const headingRef = useRef<HTMLHeadingElement | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});

  useEffect(() => {
    headingRef.current?.focus();
  }, [result]);

  const { analysis, actionPlan } = result;
  const urgencyInfo = URGENCY_META[analysis.urgency.level];
  const showCall112 = analysis.urgency.level === 'critical' || analysis.urgency.level === 'high';

  const handleFollowUpSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (hasUsedFollowUp || isReRunning) return;
    const nonEmpty: Record<string, string> = {};
    for (const q of analysis.followUpQuestions) {
      const val = answers[q]?.trim();
      if (val) nonEmpty[q] = val;
    }
    if (Object.keys(nonEmpty).length === 0) return;
    await onSubmitFollowUp(nonEmpty);
  };

  return (
    <div className="results-flow">
      <h2 ref={headingRef} tabIndex={-1} className="results-heading">
        {c.resultsHeading}
      </h2>

      {/* 1. Always-visible Call 112 CTA (urgent alert for critical/high, calm strip otherwise) + verify note */}
      <section
        className={showCall112 ? 'call-112-banner' : 'emergency-strip'}
        role={showCall112 ? 'alert' : undefined}
        aria-label={c.call112Btn}
      >
        <p>
          <strong>{showCall112 ? c.call112Banner : c.call112Calm}</strong>
        </p>
        <a href="tel:112" className="btn btn-danger">
          {c.call112Btn}
        </a>
        <p className="resource-meta">{c.call112VerifyNote}</p>
      </section>
      <p className="disclaimer-line">{result.disclaimer}</p>

      {/* 2. Urgency level with icon, text, and reasoning (never colour alone) */}
      <section
        className={`urgency-card urgency-${analysis.urgency.level}`}
        aria-label={urgencyInfo[language]}
      >
        <p className="urgency-title">
          <span aria-hidden="true">{urgencyInfo.icon} </span>
          <strong>{urgencyInfo[language]}</strong>
        </p>
        <p>{analysis.urgency.reasoning}</p>
      </section>

      {/* 3. AI-generated, unverified label with confidence */}
      <div className="trust-bar" role="status">
        <strong>{result.verificationLabel}</strong>
        <span>
          {' '}
          · {c.confidence}: {Math.round(analysis.urgency.confidence * 100)}%
        </span>
      </div>

      {/* 4. Situation summary */}
      <section className="result-card">
        <h3>{c.summary}</h3>
        <p>{analysis.summary}</p>
      </section>

      {/* 5. Risks */}
      {analysis.risks.length > 0 && (
        <section className="result-card">
          <h3>{c.risks}</h3>
          <ul>
            {analysis.risks.map((risk, idx) => (
              <li key={`risk-${idx}`}>{risk}</li>
            ))}
          </ul>
        </section>
      )}

      {/* 6. Evidence quotes */}
      {analysis.evidenceQuotes.length > 0 && (
        <section className="result-card">
          <h3>{c.evidence}</h3>
          <ul>
            {analysis.evidenceQuotes.map((quote, idx) => (
              <li key={`ev-${idx}`}>“{quote}”</li>
            ))}
          </ul>
        </section>
      )}

      {/* 7. Unknowns and follow-up questions (1 re-run allowed) */}
      <section className="result-card">
        <h3>{c.unknowns}</h3>
        <ul>
          {analysis.unknowns.map((item, idx) => (
            <li key={`unk-${idx}`}>{item}</li>
          ))}
        </ul>

        {analysis.followUpQuestions.length > 0 && (
          <form onSubmit={handleFollowUpSubmit} className="followup-form">
            <h4>{c.followUps}</h4>
            {analysis.followUpQuestions.map((question, idx) => {
              const id = `fq-${idx}`;
              return (
                <div key={id} className="field-group">
                  <label htmlFor={id} className="field-label">
                    {question}
                  </label>
                  <input
                    id={id}
                    type="text"
                    maxLength={240}
                    disabled={hasUsedFollowUp || isReRunning}
                    value={answers[question] ?? ''}
                    onChange={(e) =>
                      setAnswers((prev) => ({ ...prev, [question]: e.target.value }))
                    }
                    placeholder={c.followUpPlaceholder}
                  />
                </div>
              );
            })}
            {hasUsedFollowUp ? (
              <p className="status-text" aria-live="polite">
                {c.reRunUsed}
              </p>
            ) : (
              <button type="submit" className="btn btn-secondary" disabled={isReRunning}>
                {c.reRunBtn}
              </button>
            )}
          </form>
        )}
      </section>

      {/* 8. Step-by-step action plan with tick-off checklist */}
      <ActionPlanChecklist
        actionPlan={actionPlan}
        checkedActions={checkedActions}
        onToggleAction={onToggleAction}
      />

      {/* 9. Matching verified resources */}
      <ResourceList
        category={analysis.category}
        recommendedResourceTypes={analysis.recommendedResourceTypes}
        placeName={placeName}
      />
    </div>
  );
}
