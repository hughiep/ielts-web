import type { QuestionSection } from '@/modules/reading/types'

import { ChoiceQuestion } from './ChoiceQuestion'
import { DiagramQuestion } from './DiagramQuestion'
import { MatchingQuestion } from './MatchingQuestion'
import { StatementQuestion } from './StatementQuestion'
import { TextQuestion } from './TextQuestion'

export interface QuestionUIProps {
  section: QuestionSection
  answers: Record<number, string>
  onAnswer: (questionNumber: number, value: string) => void
  disabled?: boolean
}

export function getRangeStart(range: string) {
  const [start] = range.split('-')
  const value = Number(start)

  return Number.isFinite(value) ? value : 0
}

export function getItemNumber(section: QuestionSection, index: number) {
  const number = section.items?.[index]?.number

  return typeof number === 'number' ? number : getRangeStart(section.range) + index
}

export function getFallbackNumbers(section: QuestionSection) {
  return Object.keys(section.answers || {})
    .map(Number)
    .filter((number) => Number.isFinite(number))
    .sort((a, b) => a - b)
}

export function formatOption(option: string | { id: string; text: string }) {
  return typeof option === 'string' ? option : `${option.id}. ${option.text}`
}

export function optionValue(option: string | { id: string; text: string }) {
  return typeof option === 'string' ? option : option.id
}

export function QuestionRenderer(props: QuestionUIProps) {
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
