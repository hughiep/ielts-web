import type { QuestionUIProps } from './QuestionRenderer'
import { getFallbackNumbers, getItemNumber } from './QuestionRenderer'

const FALLBACK_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H']

function choicesForItem(item: NonNullable<QuestionUIProps['section']['items']>[number]) {
  const entries = Object.entries(item.options || {})

  return entries.length ? entries : FALLBACK_LETTERS.map((letter) => [letter, letter] as const)
}

export function ChoiceQuestion({ section, answers, onAnswer, disabled }: QuestionUIProps) {
  const fallbackNumbers = getFallbackNumbers(section)

  return (
    <div className="space-y-4">
      {section.items?.map((item, index) => {
        const number = getItemNumber(section, index)
        const choices = choicesForItem(item)

        return (
          <fieldset className="space-y-3 rounded-xl border border-default-200 p-3" disabled={disabled} key={number}>
            <legend className="text-sm font-medium">Question {number}</legend>
            {item.text ? <p className="whitespace-pre-wrap text-sm text-default-600">{item.text}</p> : null}
            <div className="space-y-2">
              {choices.map(([value, label]) => (
                <label className="flex items-start gap-2 text-sm" key={value}>
                  <input checked={answers[number] === value} disabled={disabled} name={`question-${number}`} onChange={() => onAnswer(number, value)} type="radio" />
                  <span><span className="font-medium">{value}.</span> {label}</span>
                </label>
              ))}
            </div>
          </fieldset>
        )
      })}

      {fallbackNumbers.map((number) => (
        <label className="grid gap-2 rounded-xl border border-default-200 p-3 sm:grid-cols-[1fr_180px] sm:items-center" key={number}>
          <span className="text-sm font-medium">Question {number}</span>
          <select
            className="rounded-xl border border-default-200 bg-background px-3 py-2 text-sm disabled:opacity-50"
            disabled={disabled}
            onChange={(event) => onAnswer(number, event.target.value)}
            value={answers[number] || ''}
          >
            <option value="">Select</option>
            {FALLBACK_LETTERS.map((letter) => <option key={letter} value={letter}>{letter}</option>)}
          </select>
        </label>
      ))}
    </div>
  )
}
