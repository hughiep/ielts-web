import type { Passage } from '@/modules/reading/types'

import { BookmarkButton } from './BookmarkButton'
import { passageParagraphs } from './exam-ui'

export function PassagePanel({ book, passage, testId }: { book: string; passage: Passage; testId: string }) {
  const paragraphs = passageParagraphs(passage.text)

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <div className="flex shrink-0 items-center justify-between border-b border-border bg-white px-4 py-2">
        <div className="min-w-0 space-y-1">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-primary">Reading Passage {passage.passage}</p>
          <h2 className="truncate text-xl font-semibold text-foreground">{passage.title}</h2>
          <p className="text-xs text-muted-foreground">Pages {passage.pages.join(', ')}</p>
        </div>
        <BookmarkButton book={book} passageId={passage.passage} questionNumber={null} testId={testId} />
      </div>
      <div className="flex-1 overflow-y-auto">
        <article className="mx-auto max-w-2xl px-6 py-5">
          {paragraphs.map((paragraph, index) => (
            <p className={`mb-3 text-sm leading-[1.85] tracking-wide text-foreground ${index === 0 ? 'text-base font-bold' : ''}`} key={`${passage.passage}-${index}`}>
              {paragraph}
            </p>
          ))}
        </article>
      </div>
    </div>
  )
}
