import { TextQuestion } from './TextQuestion'
import type { QuestionUIProps } from './QuestionRenderer'

export function DiagramQuestion(props: QuestionUIProps) {
  return <TextQuestion {...props} />
}
