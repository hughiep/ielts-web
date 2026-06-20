import { BADGE_STYLES, badgeColorForType, getFallbackNumbers, getItemNumber } from '../exam-ui'
import type { QuestionUIProps } from './QuestionRenderer'

const FALLBACK_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H']

function choicesForItem(item: NonNullable<QuestionUIProps['section']['items']>[number]) {
  const entries = Object.entries(item.options || {})

  return entries.length ? entries : FALLBACK_LETTERS.map((letter) => [letter, letter] as const)
}

function QuestionPill({ n, color }: { n: number; color: keyof typeof BADGE_STYLES }) {
  return <span className={`inline-flex h-[26px] min-w-[26px] shrink-0 items-center justify-center rounded-full text-xs font-bold ${BADGE_STYLES[color].number}`}>{n}</span>
}

export function ChoiceQuestion({ section, answers, onAnswer, disabled }: QuestionUIProps) {
  const color = badgeColorForType(section.type)
  const fallbackNumbers = getFallbackNumbers(section)
  const itemNumbers = section.items?.map((_, index) => getItemNumber(section, index)) || []
  const extraNumbers = fallbackNumbers.filter((number) => !itemNumbers.includes(number))

  return (
    <div>
      {section.items?.map((item, index) => {
        const number = getItemNumber(section, index)
        const choices = choicesForItem(item)

        return (
          <div className="border-b border-border/40 py-4 last:border-0" key={number}>
            <div className="mb-3 flex items-start gap-3">
              <QuestionPill color={color} n={number} />
              {item.text ? <p className="flex-1 whitespace-pre-wrap text-[15px] font-normal leading-7 text-foreground">{item.text}</p> : null}
            </div>
            <div className="ml-9 space-y-1.5">
              {choices.map(([value, label]) => {
                const selected = answers[number] === value

                return (
                  <button
                    className={`flex w-full items-center gap-3 rounded-lg border px-3 py-2 text-left text-[15px] font-normal transition-all ${
                      selected ? 'border-primary bg-primary/5 text-foreground' : 'border-border bg-white text-foreground hover:border-primary/30 hover:bg-muted/30'
                    }`}
                    disabled={disabled}
                    key={value}
                    onClick={() => onAnswer(number, value)}
                    type="button"
                  >
                    <span className={`flex h-[22px] min-w-[22px] items-center justify-center rounded-full border text-xs font-bold transition-all ${selected ? 'border-primary bg-primary text-white' : 'border-border text-muted-foreground'}`}>
                      {value}
                    </span>
                    <span className="leading-snug">{label}</span>
                  </button>
                )
              })}
            </div>
          </div>
        )
      })}

      {extraNumbers.map((number) => (
        <label className="flex items-center gap-3 border-b border-border/40 py-3 last:border-0" key={number}>
          <QuestionPill color={color} n={number} />
          <select
            className="h-10 rounded-lg border border-border bg-white px-3 text-[15px] font-normal transition-all focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25 disabled:opacity-50"
            disabled={disabled}
            onChange={(event) => onAnswer(number, event.target.value)}
            value={answers[number] || ''}
          >
            <option value="">Select</option>
            {FALLBACK_LETTERS.map((letter) => (
              <option key={letter} value={letter}>
                {letter}
              </option>
            ))}
          </select>
        </label>
      ))}
    </div>
  )
}
