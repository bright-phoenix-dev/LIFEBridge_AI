import { useState } from 'react';
import {
  FALLBACK_CATEGORIES,
  FALLBACK_GUIDES,
  normalizeFallbackCategory,
  type FallbackCategory,
} from '../data/fallbackGuides.js';
import { useI18n } from '../i18n/index.js';
import { ActionPlanChecklist } from './ActionPlanChecklist.js';
import { ResourceList } from './ResourceList.js';

interface DeterministicFallbackProps {
  initialCategory?: string;
  reasonMessage?: string;
  placeName?: string;
}

const COPY = {
  en: {
    heading: 'Offline Quick Safety Guide (No AI)',
    trustBadge: 'Curated safety guide (no AI)',
    call112Prompt: 'For immediate danger, call India’s national emergency number 112 first.',
    verifyNote: 'Verify local numbers on official portals before relying on them.',
    call112Btn: 'Call 112 now',
    categoryGroup: 'Choose emergency category',
    sourcePrefix: 'Official guide source:',
    lastVerified: 'Last checked:',
  },
  hi: {
    heading: 'ऑफ़लाइन त्वरित सुरक्षा गाइड (बिना AI)',
    trustBadge: 'सत्यापित स्रोतों पर आधारित सुरक्षा गाइड (बिना AI)',
    call112Prompt: 'तुरंत खतरे की स्थिति में पहले राष्ट्रीय आपातकालीन नंबर 112 पर कॉल करें।',
    verifyNote: 'उपयोग से पहले आधिकारिक पोर्टल पर स्थानीय नंबर की पुष्टि करें।',
    call112Btn: 'अभी 112 पर कॉल करें',
    categoryGroup: 'आपातकाल की श्रेणी चुनें',
    sourcePrefix: 'आधिकारिक गाइड स्रोत:',
    lastVerified: 'अंतिम जाँच:',
  },
} as const;

/**
 * Zero-AI deterministic safety guide allowing category selection across the
 * 7 core categories and automatically shown whenever AI analysis is unavailable.
 */
export function DeterministicFallback({
  initialCategory = 'public_safety',
  reasonMessage,
  placeName,
}: DeterministicFallbackProps) {
  const { language, t } = useI18n();
  const c = COPY[language];
  const [category, setCategory] = useState<FallbackCategory>(() =>
    normalizeFallbackCategory(initialCategory),
  );
  const [checkedActions, setCheckedActions] = useState<string[]>([]);

  const guide = FALLBACK_GUIDES[category];

  const handleToggleAction = (step: string) => {
    setCheckedActions((prev) =>
      prev.includes(step) ? prev.filter((item) => item !== step) : [...prev, step],
    );
  };

  return (
    <div className="results-flow">
      <h2 className="results-heading">{c.heading}</h2>

      {reasonMessage && (
        <div className="emergency-strip" role="alert">
          <p>{reasonMessage}</p>
        </div>
      )}

      <section className="call-112-banner" aria-label={c.call112Btn}>
        <p>
          <strong>{c.call112Prompt}</strong>
        </p>
        <a href="tel:112" className="btn btn-danger">
          {c.call112Btn}
        </a>
        <p className="resource-meta">
          {t.emergencyDisclaimer} {c.verifyNote}
        </p>
      </section>

      <div className="trust-bar" role="status">
        <strong>{c.trustBadge}</strong>
      </div>

      <section className="result-card" aria-label={c.categoryGroup}>
        <h3>{c.categoryGroup}</h3>
        <div className="action-row" role="group" aria-label={c.categoryGroup}>
          {FALLBACK_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              className={cat === category ? 'btn btn-primary' : 'btn btn-secondary'}
              aria-pressed={cat === category}
              onClick={() => {
                setCategory(cat);
                setCheckedActions([]);
              }}
            >
              {FALLBACK_GUIDES[cat].label[language]}
            </button>
          ))}
        </div>

        <p className="resource-meta">
          {c.sourcePrefix}{' '}
          <a href={guide.sourceUrl} target="_blank" rel="noopener noreferrer">
            {guide.sourceName[language]}
          </a>{' '}
          · {c.lastVerified} <time>{guide.lastVerified}</time>
        </p>
      </section>

      <ActionPlanChecklist
        actionPlan={guide.actionPlan[language]}
        checkedActions={checkedActions}
        onToggleAction={handleToggleAction}
      />

      <ResourceList category={category} placeName={placeName} />
    </div>
  );
}
