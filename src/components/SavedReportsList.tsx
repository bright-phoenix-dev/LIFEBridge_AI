import { useState } from 'react';
import { useI18n } from '../i18n/index.js';
import type { IncidentReport } from '../schemas/incidentReport.js';

interface SavedReportsListProps {
  reports: readonly IncidentReport[];
  onSelectReport: (report: IncidentReport) => void;
  onDeleteAll: () => void | Promise<void>;
}

const COPY = {
  en: {
    heading: 'Saved reports (on this device only)',
    empty: 'No reports saved on this device.',
    open: 'Open report',
    deleteAll: 'Delete all my data',
    deletedMsg: 'All saved reports and local contacts on this device have been deleted.',
  },
  hi: {
    heading: 'सहेजी गई रिपोर्ट (केवल इसी डिवाइस पर)',
    empty: 'इस डिवाइस पर कोई रिपोर्ट सहेजी नहीं गई है।',
    open: 'रिपोर्ट खोलें',
    deleteAll: 'मेरा सारा डेटा हटाएं',
    deletedMsg: 'इस डिवाइस पर सहेजी गई सभी रिपोर्ट और स्थानीय संपर्क हटा दिए गए हैं।',
  },
} as const;

/** Local-only report history with a one-tap "Delete all my data" control. */
export function SavedReportsList({ reports, onSelectReport, onDeleteAll }: SavedReportsListProps) {
  const { language } = useI18n();
  const c = COPY[language];
  const [status, setStatus] = useState<string | null>(null);

  const handleDeleteAll = async () => {
    await onDeleteAll();
    setStatus(c.deletedMsg);
  };

  return (
    <section className="result-card no-print" aria-labelledby="history-heading">
      <div className="top-bar">
        <h2 id="history-heading">{c.heading}</h2>
        <button type="button" className="btn btn-danger" onClick={handleDeleteAll}>
          {c.deleteAll}
        </button>
      </div>

      {status && (
        <p className="status-text" aria-live="polite">
          {status}
        </p>
      )}

      {reports.length === 0 ? (
        <p className="helper-text">{c.empty}</p>
      ) : (
        <ul className="resource-list">
          {reports.map((rep) => (
            <li key={rep.id} className="resource-card">
              <p>
                <strong>{rep.analysis.urgency.level.toUpperCase()}</strong> ·{' '}
                <time>{rep.when}</time>
              </p>
              <p>{rep.what}</p>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => onSelectReport(rep)}
              >
                {c.open}
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
