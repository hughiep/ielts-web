import { Card, CardContent, CardHeader, Chip } from '@heroui/react'

import type { Passage } from '@/modules/reading/types'

export function PassagePanel({ passage }: { passage: Passage }) {
  return (
    <Card className="h-full">
      <CardHeader className="flex-col items-start gap-2">
        <Chip color="accent" variant="soft">
          Passage {passage.passage}
        </Chip>
        <div>
          <h2 className="text-2xl font-semibold">{passage.title}</h2>
          <p className="text-sm text-default-500">Pages {passage.pages.join(', ')}</p>
        </div>
      </CardHeader>
      <CardContent>
        <article className="max-h-[70vh] overflow-y-auto whitespace-pre-wrap rounded-xl bg-default-50 p-4 leading-8 text-default-700">
          {passage.text}
        </article>
      </CardContent>
    </Card>
  )
}
