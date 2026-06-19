import { Card, CardContent, CardHeader, Chip } from '@heroui/react'

import type { Passage } from '@/modules/reading/types'

import { BookmarkButton } from './BookmarkButton'

export function PassagePanel({ book, passage, testId }: { book: string; passage: Passage; testId: string }) {
  return (
    <Card className="h-full">
      <CardHeader className="flex-col items-start gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2">
          <Chip color="accent" variant="soft">
            Passage {passage.passage}
          </Chip>
          <div>
            <h2 className="text-2xl font-semibold">{passage.title}</h2>
            <p className="text-sm text-default-500">Pages {passage.pages.join(', ')}</p>
          </div>
        </div>
        <BookmarkButton book={book} passageId={passage.passage} questionNumber={null} testId={testId} />
      </CardHeader>
      <CardContent>
        <article className="max-h-[70vh] overflow-y-auto whitespace-pre-wrap rounded-xl bg-default-50 p-4 leading-8 text-default-700">
          {passage.text}
        </article>
      </CardContent>
    </Card>
  )
}
