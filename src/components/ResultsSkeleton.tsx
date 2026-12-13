import { useI18n } from '../i18n/index.js';

/**
 * Reserved-height loading skeleton matching the results layout so the page
 * does not jump when analysis arrives (CLS near 0).
 */
export function ResultsSkeleton() {
  const { language } = useI18n();
  const statusText =
    language === 'hi' ? 'रिपोर्ट का विश्लेषण किया जा रहा है...' : 'Analyzing report, please wait...';

  return (
    <section
      className="results-skeleton"
      aria-busy="true"
      aria-live="polite"
      aria-label={statusText}
    >
      <p className="status-text">{statusText}</p>
      <div className="skeleton-block skeleton-banner" aria-hidden="true" />
      <div className="skeleton-block skeleton-urgency" aria-hidden="true" />
      <div className="skeleton-block skeleton-summary" aria-hidden="true" />
      <div className="skeleton-block skeleton-list" aria-hidden="true" />
      <div className="skeleton-block skeleton-list" aria-hidden="true" />
    </section>
  );
}
