import { useI18n } from '../i18n/index.js';
import type { ActionPlan } from '../schemas/analysisResult.js';

interface ActionPlanChecklistProps {
  actionPlan: ActionPlan;
  checkedActions: readonly string[];
  onToggleAction: (step: string) => void;
}

const COPY = {
  en: {
    heading: 'Step-by-step action plan',
    immediate: 'Do right now',
    next: 'Next steps',
    doNot: 'What NOT to do',
    escalate: 'Call 112 immediately if',
  },
  hi: {
    heading: 'कदम-दर-कदम कार्य योजना',
    immediate: 'अभी तुरंत करें',
    next: 'अगले कदम',
    doNot: 'क्या न करें',
    escalate: 'तुरंत 112 पर कॉल करें यदि',
  },
} as const;

/** Renders priority-ordered actions with a tick-off checklist, do-not, and escalation triggers. */
export function ActionPlanChecklist({
  actionPlan,
  checkedActions,
  onToggleAction,
}: ActionPlanChecklistProps) {
  const { language } = useI18n();
  const c = COPY[language];

  const renderChecklist = (items: string[], groupPrefix: string) => (
    <ol className="checklist">
      {items.map((step, idx) => {
        const id = `${groupPrefix}-${idx}`;
        const checked = checkedActions.includes(step);
        return (
          <li key={id} className="checklist-item">
            <label htmlFor={id} className="checklist-label">
              <input
                id={id}
                type="checkbox"
                checked={checked}
                onChange={() => onToggleAction(step)}
              />
              <span className={checked ? 'step-done' : ''}>{step}</span>
            </label>
          </li>
        );
      })}
    </ol>
  );

  return (
    <section className="result-card" aria-labelledby="action-plan-heading">
      <h3 id="action-plan-heading">{c.heading}</h3>

      <h4>{c.immediate}</h4>
      {renderChecklist(actionPlan.immediateActions, 'imm')}

      {actionPlan.nextSteps.length > 0 && (
        <>
          <h4>{c.next}</h4>
          {renderChecklist(actionPlan.nextSteps, 'next')}
        </>
      )}

      {actionPlan.doNot.length > 0 && (
        <div className="do-not-box">
          <h4>
            <span aria-hidden="true">✕ </span>
            {c.doNot}
          </h4>
          <ul>
            {actionPlan.doNot.map((item, idx) => (
              <li key={`donot-${idx}`}>{item}</li>
            ))}
          </ul>
        </div>
      )}

      {actionPlan.escalationTriggers.length > 0 && (
        <div className="escalation-box">
          <h4>
            <span aria-hidden="true">▲ </span>
            {c.escalate}
          </h4>
          <ul>
            {actionPlan.escalationTriggers.map((item, idx) => (
              <li key={`esc-${idx}`}>{item}</li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
