import { useState, type FormEvent } from 'react';

/** Props for the one-time follow-up question form. */
export interface FollowUpFormProps {
  questions: readonly string[];
  heading: string;
  placeholder: string;
  submitLabel: string;
  usedLabel: string;
  hasUsedFollowUp: boolean;
  isReRunning: boolean;
  onSubmitFollowUp: (answers: Record<string, string>) => void | Promise<void>;
}

/** Follow-up question form supporting a single re-run of the AI analysis. */
export function FollowUpForm({
  questions,
  heading,
  placeholder,
  submitLabel,
  usedLabel,
  hasUsedFollowUp,
  isReRunning,
  onSubmitFollowUp,
}: FollowUpFormProps) {
  const [answers, setAnswers] = useState<Record<string, string>>({});

  if (questions.length === 0) return null;

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (hasUsedFollowUp || isReRunning) return;
    const nonEmpty: Record<string, string> = {};
    for (const q of questions) {
      const val = answers[q]?.trim();
      if (val) nonEmpty[q] = val;
    }
    if (Object.keys(nonEmpty).length === 0) return;
    await onSubmitFollowUp(nonEmpty);
  };

  return (
    <form onSubmit={handleSubmit} className="followup-form">
      <h4>{heading}</h4>
      {questions.map((question, idx) => {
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
              onChange={(e) => setAnswers((prev) => ({ ...prev, [question]: e.target.value }))}
              placeholder={placeholder}
            />
          </div>
        );
      })}
      {hasUsedFollowUp ? (
        <p className="status-text" aria-live="polite">
          {usedLabel}
        </p>
      ) : (
        <button type="submit" className="btn btn-secondary" disabled={isReRunning}>
          {submitLabel}
        </button>
      )}
    </form>
  );
}
