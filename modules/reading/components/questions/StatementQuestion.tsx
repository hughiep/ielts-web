import type { QuestionUIProps } from './QuestionRenderer'

const LABELS = {
  YNTNG: ['YES', 'NO', 'NOT GIVEN'],
  TFNG: ['TRUE', 'FALSE', 'NOT GIVEN'],
}

export function StatementQuestion({ section, answers, onAnswer, disabled }: QuestionUIProps) {
  const labels = section.type === 'TFNG' ? LABELS.TFNG : LABELS.YNTNG

  return (
    <div className="space-y-4">
      {section.statements?.map((statement) => (
        <fieldset className="space-y-2 rounded-xl border border-default-200 p-3" disabled={disabled} key={statement.number}>
          <legend className="text-sm font-medium">Question {statement.number}</legend>
          {statement.text ? <p className="text-sm text-default-600">{statement.text}</p> : null}
          <div className="flex flex-wrap gap-3">
            {labels.map((label) => (
              <label className="flex items-center gap-2 text-sm" key={label}>
                <input checked={answers[statement.number] === label} disabled={disabled} name={`question-${statement.number}`} onChange={() => onAnswer(statement.number, label)} type="radio" />
                {label}
              </label>
            ))}
          </div>
        </fieldset>
      ))}
    </div>
  )
}
