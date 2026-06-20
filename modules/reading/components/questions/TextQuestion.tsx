import { ChevronDown } from 'lucide-react'

import { BADGE_STYLES, badgeColorForType, formatOption, getFallbackNumbers, getItemNumber } from '../exam-ui'
import type { QuestionUIProps } from './QuestionRenderer'

function QuestionPill({ n, color }: { n: number; color: keyof typeof BADGE_STYLES }) {
  return <span className={`inline-flex h-[26px] min-w-[26px] shrink-0 items-center justify-center rounded-full text-xs font-bold ${BADGE_STYLES[color].number}`}>{n}</span>
}

export function TextQuestion({ section, answers, onAnswer, disabled }: QuestionUIProps) {
  const color = badgeColorForType(section.type)
  const hasWordBank = Boolean(section.options?.length)
  const fallbackNumbers = getFallbackNumbers(section)
  const itemNumbers = section.items?.map((_, index) => getItemNumber(section, index)) || []
  const extraNumbers = fallbackNumbers.filter((number) => !itemNumbers.includes(number))

  return (
    <div>
      {section.example ? <div className="border-b border-border/40 py-2 text-sm font-normal text-muted-foreground">Example: {section.example.text} Answer: {section.example.answer}</div> : null}

      {hasWordBank ? (
        <div className="flex flex-wrap gap-1.5 border-b border-border/40 py-3 text-sm text-muted-foreground">
          {section.options?.map((option) => (
            <span key={formatOption(option)} className="rounded-md border border-border bg-white px-2.5 py-1 font-medium text-foreground">
              {formatOption(option)}
            </span>
          ))}
        </div>
      ) : null}

      {section.items?.map((item, index) => {
        const number = getItemNumber(section, index)

        return (
          <label className="flex items-start gap-3 border-b border-border/40 py-3 last:border-0" key={number}>
            <QuestionPill color={color} n={number} />
            <div className="min-w-0 flex-1 space-y-1.5">
              {item.text ? <p className="whitespace-pre-wrap text-[15px] font-normal leading-7 text-foreground">{item.text}</p> : null}
              {hasWordBank ? (
                <div className="relative max-w-xs">
                  <select
                    className="h-10 w-full cursor-pointer appearance-none rounded-lg border border-border bg-white px-3 pr-8 text-[15px] font-normal transition-all focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25 disabled:opacity-50"
                    disabled={disabled}
                    onChange={(event) => onAnswer(number, event.target.value)}
                    value={answers[number] || ''}
                  >
                    <option value="">Select...</option>
                    {section.options?.map((option) => (
                      <option key={formatOption(option)} value={formatOption(option)}>
                        {formatOption(option)}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" size={12} />
                </div>
              ) : (
                <input
                  className="h-10 w-full rounded-lg border border-border bg-white px-3 text-[15px] font-normal transition-all placeholder:text-muted-foreground/50 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25 disabled:opacity-50"
                  disabled={disabled}
                  onChange={(event) => onAnswer(number, event.target.value)}
                  placeholder="Type your answer..."
                  type="text"
                  value={answers[number] || ''}
                />
              )}
            </div>
          </label>
        )
      })}

      {extraNumbers.map((number) => (
        <label className="flex items-center gap-3 border-b border-border/40 py-3 last:border-0" key={number}>
          <QuestionPill color={color} n={number} />
          <input
            className="h-10 flex-1 rounded-lg border border-border bg-white px-3 text-[15px] font-normal transition-all placeholder:text-muted-foreground/50 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25 disabled:opacity-50"
            disabled={disabled}
            onChange={(event) => onAnswer(number, event.target.value)}
            placeholder="Type your answer..."
            type="text"
            value={answers[number] || ''}
          />
        </label>
      ))}
    </div>
  )
}
