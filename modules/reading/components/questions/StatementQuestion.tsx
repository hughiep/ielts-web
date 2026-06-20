import { BADGE_STYLES, badgeColorForType } from '../exam-ui'
import type { QuestionUIProps } from './QuestionRenderer'

const LABELS = {
  YNTNG: ['YES', 'NO', 'NOT GIVEN'],
  TFNG: ['TRUE', 'FALSE', 'NOT GIVEN'],
}

const SELECTED: Record<string, string> = {
  YES: 'border-emerald-400 bg-emerald-500 text-white',
  TRUE: 'border-emerald-400 bg-emerald-500 text-white',
  NO: 'border-red-400 bg-red-500 text-white',
  FALSE: 'border-red-400 bg-red-500 text-white',
  'NOT GIVEN': 'border-amber-400 bg-amber-400 text-white',
}

function QuestionPill({ n, color }: { n: number; color: keyof typeof BADGE_STYLES }) {
  return <span className={`inline-flex h-[26px] min-w-[26px] shrink-0 items-center justify-center rounded-full text-xs font-bold ${BADGE_STYLES[color].number}`}>{n}</span>
}

export function StatementQuestion({ section, answers, onAnswer, disabled }: QuestionUIProps) {
  const labels = section.type === 'TFNG' ? LABELS.TFNG : LABELS.YNTNG
  const color = badgeColorForType(section.type)

  return (
    <div>
      {section.statements?.map((statement) => (
        <div className="flex items-start gap-3 border-b border-border/40 py-3 last:border-0" key={statement.number}>
          <QuestionPill color={color} n={statement.number} />
          <div className="min-w-0 flex-1 space-y-2">
            {statement.text ? <p className="text-[15px] font-normal leading-7 text-foreground">{statement.text}</p> : null}
            <div className="flex flex-wrap gap-2">
              {labels.map((label) => {
                const selected = answers[statement.number] === label

                return (
                  <button
                    className={`rounded-lg border px-3 py-1.5 text-xs font-bold transition-all ${selected ? SELECTED[label] : 'border-border bg-white text-muted-foreground hover:border-muted-foreground/40'}`}
                    disabled={disabled}
                    key={label}
                    onClick={() => onAnswer(statement.number, label)}
                    type="button"
                  >
                    {label}
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}
