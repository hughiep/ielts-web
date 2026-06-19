import type { QuestionUIProps } from './QuestionRenderer'
import { formatOption, getItemNumber, optionValue } from './QuestionRenderer'

function optionList(section: QuestionUIProps['section']) {
  if (section.headings?.length) return section.headings.map((heading) => ({ value: heading.id, label: `${heading.id}. ${heading.text}` }))
  if (section.options?.length) return section.options.map((option) => ({ value: optionValue(option), label: formatOption(option) }))

  const itemOptions = section.items?.find((item) => item.options && Object.keys(item.options).length)?.options || {}

  return Object.entries(itemOptions).map(([value, label]) => ({ value, label: `${value}. ${label}` }))
}

export function MatchingQuestion({ section, answers, onAnswer, disabled }: QuestionUIProps) {
  const options = optionList(section)

  return (
    <div className="space-y-4">
      {options.length ? (
        <div className="space-y-1 rounded-xl bg-default-50 p-3 text-sm text-default-600">
          {options.map((option) => <p key={option.value}>{option.label}</p>)}
        </div>
      ) : null}

      {section.items?.map((item, index) => {
        const number = getItemNumber(section, index)

        return (
          <label className="grid gap-2 rounded-xl border border-default-200 p-3 sm:grid-cols-[minmax(0,1fr)_180px] sm:items-center" key={number}>
            <span>
              <span className="block text-sm font-medium">Question {number}</span>
              {item.text ? <span className="block whitespace-pre-wrap text-sm text-default-500">{item.text}</span> : null}
            </span>
            <select
              className="rounded-xl border border-default-200 bg-background px-3 py-2 text-sm disabled:opacity-50"
              disabled={disabled}
              onChange={(event) => onAnswer(number, event.target.value)}
              value={answers[number] || ''}
            >
              <option value="">Select</option>
              {options.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
        )
      })}
    </div>
  )
}
