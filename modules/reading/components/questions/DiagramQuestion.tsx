import { diagramSourceForSection } from '../exam-ui'
import { TextQuestion } from './TextQuestion'
import type { QuestionUIProps } from './QuestionRenderer'

export function DiagramQuestion(props: QuestionUIProps) {
  const source = diagramSourceForSection(props.section, props.passageDiagrams || [])

  return (
    <div className="py-3">
      {source ? (
        <div className="mb-3 overflow-hidden rounded-xl border border-border bg-muted/40 p-3">
          <img alt={`Diagram for questions ${props.section.range}`} className="mx-auto max-h-[360px] w-auto max-w-full object-contain" src={source} />
        </div>
      ) : null}
      <TextQuestion {...props} />
    </div>
  )
}
