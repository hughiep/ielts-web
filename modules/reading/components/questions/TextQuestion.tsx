import { Input } from '@heroui/react'

import type { QuestionUIProps } from './QuestionRenderer'
import { formatOption, getFallbackNumbers, getItemNumber } from './QuestionRenderer'

export function TextQuestion({ section, answers, onAnswer, disabled }: QuestionUIProps) {
  const fallbackNumbers = getFallbackNumbers(section)
  const hasWordBank = Boolean(section.options?.length)

  return (
    <div className="space-y-4">
      {section.example ? (
        <div className="rounded-xl bg-default-50 p-3 text-sm text-default-600">
          Example: {section.example.text} Answer: {section.example.answer}
        </div>
      ) : null}

      {hasWordBank ? (
        <div className="flex flex-wrap gap-2 rounded-xl bg-default-50 p-3 text-sm text-default-600">
          {section.options?.map((option) => <span key={formatOption(option)}>{formatOption(option)}</span>)}
        </div>
      ) : null}

      {section.items?.map((item, index) => {
        const number = getItemNumber(section, index)

        return (
          <label className="block space-y-2" key={number}>
            <span className="text-sm font-medium">Question {number}</span>
            {item.text ? <span className="block whitespace-pre-wrap text-sm text-default-500">{item.text}</span> : null}
            {hasWordBank ? (
              <select
                className="w-full rounded-xl border border-default-200 bg-background px-3 py-2 text-sm disabled:opacity-50"
                disabled={disabled}
                onChange={(event) => onAnswer(number, event.target.value)}
                value={answers[number] || ''}
              >
                <option value="">Select answer</option>
                {section.options?.map((option) => (
                  <option key={formatOption(option)} value={formatOption(option)}>
                    {formatOption(option)}
                  </option>
                ))}
              </select>
            ) : (
              <Input disabled={disabled} onChange={(event) => onAnswer(number, event.target.value)} value={answers[number] || ''} variant="primary" />
            )}
          </label>
        )
      })}

      {fallbackNumbers.map((number) => (
        <label className="block space-y-2" key={number}>
          <span className="text-sm font-medium">Question {number}</span>
          <Input disabled={disabled} onChange={(event) => onAnswer(number, event.target.value)} value={answers[number] || ''} variant="primary" />
        </label>
      ))}
    </div>
  )
}
