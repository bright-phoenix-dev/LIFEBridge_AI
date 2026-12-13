import { useState } from 'react';
import { useI18n } from '../i18n/index.js';
import type { Language } from '../schemas/incidentInput.js';
import type { IncidentReport } from '../schemas/incidentReport.js';
import { downloadReportJson, formatReportPlainText } from '../services/reportBuilder.js';

interface ReportExportPanelProps {
  report: IncidentReport;
  onSaveToHistory: (report: IncidentReport) => void | Promise<void>;
}

const COPY = {
  en: {
    heading: 'Shareable Smart Report',
    langLabel: 'Report language',
    copyBtn: 'Copy for WhatsApp / SMS',
    copied: 'Report copied to clipboard.',
    copyFailed: 'Could not copy automatically. Select the text below.',
    printBtn: 'Print / Save PDF',
    jsonBtn: 'Download JSON',
    saveBtn: 'Save to this device',
    saved: 'Saved to report history on this device.',
  },
  hi: {
    heading: 'साझा करने योग्य स्मार्ट रिपोर्ट',
    langLabel: 'रिपोर्ट की भाषा',
    copyBtn: 'WhatsApp / SMS के लिए कॉपी करें',
    copied: 'रिपोर्ट क्लिपबोर्ड पर कॉपी हो गई।',
    copyFailed: 'कॉपी नहीं हो सका। नीचे दिए गए टेक्स्ट को चुनें।',
    printBtn: 'प्रिंट / PDF सहेजें',
    jsonBtn: 'JSON डाउनलोड करें',
    saveBtn: 'इस डिवाइस पर सहेजें',
    saved: 'रिपोर्ट इस डिवाइस के इतिहास में सहेजी गई।',
  },
} as const;

/** Displays and exports a structured incident report in English or Hindi. */
export function ReportExportPanel({ report, onSaveToHistory }: ReportExportPanelProps) {
  const { language } = useI18n();
  const c = COPY[language];
  const [exportLang, setExportLang] = useState<Language>(report.language);
  const [status, setStatus] = useState<string | null>(null);

  const plainText = formatReportPlainText(report, exportLang);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(plainText);
      setStatus(c.copied);
    } catch {
      setStatus(c.copyFailed);
    }
  };

  const handleSave = async () => {
    await onSaveToHistory(report);
    setStatus(c.saved);
  };

  return (
    <section className="result-card printable-report" aria-labelledby="smart-report-heading">
      <h2 id="smart-report-heading">{c.heading}</h2>

      <div className="action-row no-print" role="group" aria-label={c.langLabel}>
        <button
          type="button"
          className={exportLang === 'en' ? 'btn btn-primary' : 'btn btn-secondary'}
          aria-pressed={exportLang === 'en'}
          onClick={() => setExportLang('en')}
        >
          English
        </button>
        <button
          type="button"
          className={exportLang === 'hi' ? 'btn btn-primary' : 'btn btn-secondary'}
          aria-pressed={exportLang === 'hi'}
          onClick={() => setExportLang('hi')}
        >
          हिन्दी
        </button>
      </div>

      <pre className="report-preview" lang={exportLang}>
        {plainText}
      </pre>

      <div className="action-row no-print">
        <button type="button" className="btn btn-primary" onClick={handleCopy}>
          {c.copyBtn}
        </button>
        <button type="button" className="btn btn-secondary" onClick={() => window.print()}>
          {c.printBtn}
        </button>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => downloadReportJson(report)}
        >
          {c.jsonBtn}
        </button>
        <button type="button" className="btn btn-secondary" onClick={handleSave}>
          {c.saveBtn}
        </button>
      </div>

      {status && (
        <p className="status-text no-print" aria-live="polite">
          {status}
        </p>
      )}
    </section>
  );
}
