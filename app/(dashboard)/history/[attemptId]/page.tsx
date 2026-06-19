import { Button, Card, CardContent, CardHeader, Chip } from '@heroui/react'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { getAttemptForUser } from '@/modules/attempts/service'
import { requireCurrentUser } from '@/modules/auth/current-user'
import { AttemptReview } from '@/modules/reading/components/AttemptReview'
import { getTestData } from '@/modules/reading/data'

export default async function AttemptReviewPage({
  params,
}: {
  params: Promise<{ attemptId: string }>
}) {
  const user = await requireCurrentUser()
  const { attemptId } = await params
  const attempt = getAttemptForUser(user.id, attemptId)

  if (!attempt) notFound()

  const test = getTestData(attempt.book, attempt.testId)

  return (
    <div className="space-y-6">
      <div>
        <Link href="/history">
          <Button size="sm" variant="ghost">Back to history</Button>
        </Link>
      </div>

      <Card>
        <CardHeader className="flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-medium uppercase tracking-wide text-primary">{attempt.book}</p>
            <h1 className="text-3xl font-semibold">{attempt.testId} review</h1>
          </div>
          <div className="flex flex-wrap gap-2">
            <Chip color={attempt.status === 'completed' ? 'success' : attempt.status === 'expired' ? 'warning' : 'default'} variant="soft">
              {attempt.status.replace('_', ' ')}
            </Chip>
            <Chip variant="soft">{attempt.score === null ? 'Unscored' : `${attempt.score}/${attempt.total}`}</Chip>
          </div>
        </CardHeader>
        <CardContent className="text-sm text-default-500">
          Started {new Date(attempt.startedAt).toLocaleString()}
          {attempt.completedAt ? `, completed ${new Date(attempt.completedAt).toLocaleString()}` : ''}
        </CardContent>
      </Card>

      <AttemptReview attempt={attempt} test={test} />
    </div>
  )
}
