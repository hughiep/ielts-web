import { ChevronDown } from 'lucide-react'

import { BADGE_STYLES, badgeColorForType, formatOption, getItemNumber, optionValue } from '../exam-ui'
import type { QuestionUIProps } from './QuestionRenderer'

function optionList(section: QuestionUIProps['section']) {
  if (section.headings?.length) return section.headings.map((heading) => ({ value: heading.id, display: `${heading.id}. ${heading.text}` }))
  if (section.options?.length) return section.options.map((option) => ({ value: optionValue(option), display: formatOption(option) }))

  const itemOptions = section.items?.find((item) => item.options && Object.keys(item.options).length)?.options || {}

  return Object.entries(itemOptions).map(([value, label]) => ({ value, display: `${value}. ${label}` }))
}

function QuestionPill({ n, color }: { n: number; color: keyof typeof BADGE_STYLES }) {
  return <span className={`inline-flex h-[26px] min-w-[26px] shrink-0 items-center justify-center rounded-full text-xs font-bold ${BADGE_STYLES[color].number}`}>{n}</span>
}

export function MatchingQuestion({ section, answers, onAnswer, disabled }: QuestionUIProps) {
  const color = badgeColorForType(section.type)
  const options = optionList(section)

  return (
    <div>
      {options.length ? (
        <div className="space-y-1 border-b border-border/40 bg-muted/30 px-3 py-3 text-sm font-normal text-muted-foreground">
          {options.map((option) => (
            <p key={option.value}>
              {option.display}
            </p>
          ))}
        </div>
      ) : null}

      {section.items?.map((item, index) => {
        const number = getItemNumber(section, index)

        return (
          <label className="flex items-center gap-3 border-b border-border/40 py-3 last:border-0" key={number}>
            <QuestionPill color={color} n={number} />
            <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:items-center">
              {item.text ? <p className="flex-1 whitespace-pre-wrap text-[15px] font-normal leading-7 text-foreground">{item.text}</p> : null}
              <div className="relative shrink-0">
                <select
                  className="h-10 min-w-[120px] cursor-pointer appearance-none rounded-lg border border-border bg-white px-3 pr-8 text-[15px] font-normal transition-all focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25 disabled:opacity-50"
                  disabled={disabled}
                  onChange={(event) => onAnswer(number, event.target.value)}
                  value={answers[number] || ''}
                >
                  <option value="">Select</option>
                  {options.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.display}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" size={12} />
              </div>
            </div>
          </label>
        )
      })}
    </div>
  )
}
