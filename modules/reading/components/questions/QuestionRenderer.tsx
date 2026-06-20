import type { QuestionSection } from '@/modules/reading/types'

import { BADGE_STYLES, badgeColorForType, getFallbackNumbers, getItemNumber } from '../exam-ui'
import { ChoiceQuestion } from './ChoiceQuestion'
import { DiagramQuestion } from './DiagramQuestion'
import { MatchingQuestion } from './MatchingQuestion'
import { StatementQuestion } from './StatementQuestion'
import { TextQuestion } from './TextQuestion'

export { getFallbackNumbers, getItemNumber } from '../exam-ui'

export interface QuestionUIProps {
  section: QuestionSection
  answers: Record<number, string>
  onAnswer: (questionNumber: number, value: string) => void
  disabled?: boolean
  passageDiagrams?: string[]
}

function SectionBody(props: QuestionUIProps) {
  switch (props.section.type) {
    case 'SUMMARY_COMPLETION':
    case 'TABLE_COMPLETION':
    case 'SENTENCE_COMPLETION':
    case 'FLOW_CHART':
    case 'SHORT_ANSWER':
      return <TextQuestion {...props} />
    case 'DIAGRAM_LABEL':
      return <DiagramQuestion {...props} />
    case 'YNTNG':
    case 'TFNG':
      return <StatementQuestion {...props} />
    case 'MULTIPLE_CHOICE':
      return <ChoiceQuestion {...props} />
    case 'MATCHING':
    case 'HEADING_MATCH':
    case 'CLASSIFICATION':
      return <MatchingQuestion {...props} />
    default:
      return <TextQuestion {...props} />
  }
}

export function QuestionRenderer(props: QuestionUIProps) {
  const color = badgeColorForType(props.section.type)
  const style = BADGE_STYLES[color]

  return (
    <section className={`overflow-hidden rounded-xl border shadow-sm ${style.wrapper}`}>
      <div className="border-b border-inherit px-5 py-3.5">
        <div className="mb-1 flex flex-wrap items-center gap-2">
          <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${style.badge}`}>Questions {props.section.range}</span>
          <span className="rounded-full border border-border bg-white px-2 py-0.5 text-[11px] font-bold text-foreground">
            {props.section.type.replace(/_/g, ' ')}
          </span>
        </div>
        <p className="text-[15px] font-normal leading-7 text-muted-foreground">{props.section.instruction}</p>
        {props.section.word_limit ? <p className="mt-0.5 text-sm font-medium leading-6 text-muted-foreground">{props.section.word_limit}</p> : null}
      </div>
      <div className="bg-white px-5">
        <SectionBody {...props} />
      </div>
    </section>
  )
}
