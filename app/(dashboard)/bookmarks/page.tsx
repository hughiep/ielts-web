import { Button, Card, CardContent, CardHeader, Chip } from '@heroui/react'
import Link from 'next/link'

import { requireCurrentUser } from '@/modules/auth/current-user'
import { listBookmarks } from '@/modules/personalization/repository'

export default async function BookmarksPage() {
  const user = await requireCurrentUser()
  const bookmarks = listBookmarks(user.id)

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-medium uppercase tracking-wide text-primary">Personalization</p>
        <h1 className="text-3xl font-semibold">Bookmarks</h1>
        <p className="text-default-500">Your saved passages and questions.</p>
      </div>

      <Card>
        <CardHeader>
          <h2 className="text-xl font-semibold">Saved items</h2>
        </CardHeader>
        <CardContent className="space-y-3">
          {bookmarks.length === 0 ? (
            <p className="text-default-500">No bookmarks yet.</p>
          ) : (
            bookmarks.map((bookmark) => (
              <div className="flex flex-col gap-3 rounded-2xl border border-default-200 p-4 sm:flex-row sm:items-center sm:justify-between" key={bookmark.id}>
                <div className="space-y-2">
                  <div>
                    <p className="font-semibold">{bookmark.book}</p>
                    <p className="text-sm text-default-500">{bookmark.testId}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {bookmark.passageId ? <Chip variant="soft">Passage {bookmark.passageId}</Chip> : null}
                    {bookmark.questionNumber ? <Chip color="accent" variant="soft">Question {bookmark.questionNumber}</Chip> : null}
                  </div>
                </div>
                <Link href={`/tests/${encodeURIComponent(bookmark.book)}/${encodeURIComponent(bookmark.testId)}`}>
                  <Button variant="primary">Open test</Button>
                </Link>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  )
}
