import { Bookmark, BookmarkCheck, ChevronLeft, ChevronRight } from 'lucide-react'

import type { Passage } from '@/modules/reading/types'

import { BookmarkButton } from './BookmarkButton'
import { passageParagraphs } from './exam-ui'

interface PassagePanelProps {
  book: string
  passage: Passage
  testId: string
  isBookmarked?: boolean
  onToggleBookmark?: () => void
  previousLabel?: string
  nextLabel?: string
  onPrevious?: () => void
  onNext?: () => void
  answeredCount?: number
  totalCount?: number
}

export function PassagePanel({
  book,
  passage,
  testId,
  isBookmarked,
  onToggleBookmark,
  previousLabel,
  nextLabel,
  onPrevious,
  onNext,
  answeredCount = 0,
  totalCount = 0,
}: PassagePanelProps) {
  const paragraphs = passageParagraphs(passage.text)
  const bookmarked = Boolean(isBookmarked)

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <div className="flex shrink-0 items-center justify-between border-b border-border bg-white px-4 py-2">
        <div className="min-w-0 space-y-1">
          <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-primary">Reading Passage {passage.passage}</p>
          <h2 className="truncate text-2xl font-bold leading-tight text-foreground">{passage.title}</h2>
          <p className="text-sm font-normal text-muted-foreground">Pages {passage.pages.join(', ')}</p>
        </div>
        {onToggleBookmark ? (
          <button
            className={`flex shrink-0 items-center gap-1 rounded-lg border px-2 py-1 text-xs transition-colors ${
              bookmarked
                ? 'border-amber-200 bg-amber-50 text-amber-600'
                : 'border-border text-muted-foreground hover:border-amber-300 hover:text-amber-500'
            }`}
            onClick={onToggleBookmark}
            type="button"
          >
            {bookmarked ? <BookmarkCheck size={11} /> : <Bookmark size={11} />}
            {bookmarked ? 'Saved' : 'Save'}
          </button>
        ) : (
          <BookmarkButton book={book} passageId={passage.passage} questionNumber={null} testId={testId} />
        )}
      </div>
      <div className="flex-1 overflow-y-auto">
        <article className="mx-auto max-w-3xl px-6 py-5">
          {paragraphs.map((paragraph, index) => (
            <p className={`mb-3 text-[15px] leading-[1.85] tracking-[0.01em] text-foreground ${index === 0 ? 'text-base font-bold' : 'font-medium'}`} key={`${passage.passage}-${index}`}>
              {paragraph}
            </p>
          ))}
        </article>
      </div>
      <div className="flex shrink-0 items-center justify-between border-t border-border bg-white px-4 py-2">
        <button
          className="flex items-center gap-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground disabled:cursor-not-allowed disabled:opacity-30"
          disabled={!onPrevious}
          onClick={onPrevious}
          type="button"
        >
          <ChevronLeft size={13} />
          {previousLabel || ''}
        </button>
        <span className="text-xs font-semibold text-muted-foreground">
          {answeredCount}/{totalCount} answered
        </span>
        <button
          className="flex items-center gap-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground disabled:cursor-not-allowed disabled:opacity-30"
          disabled={!onNext}
          onClick={onNext}
          type="button"
        >
          {nextLabel || ''}
          <ChevronRight size={13} />
        </button>
      </div>
    </div>
  )
}
