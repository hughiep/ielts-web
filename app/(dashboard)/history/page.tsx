import { Card, CardContent, CardHeader, Chip } from '@heroui/react'
import Link from 'next/link'

import { requireCurrentUser } from '@/modules/auth/current-user'
import { listAttemptsForUser } from '@/modules/attempts/service'

function formatDate(value: string | null) {
  if (!value) return 'Not completed'
  return new Intl.DateTimeFormat('en', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value))
}

function formatDuration(startedAt: string, completedAt: string | null) {
  if (!completedAt) return 'In progress'

  const seconds = Math.max(0, Math.round((Date.parse(completedAt) - Date.parse(startedAt)) / 1000))
  const minutes = Math.floor(seconds / 60)
  const remainder = seconds % 60

  return `${minutes}m ${remainder}s`
}

export default async function HistoryPage() {
  const user = await requireCurrentUser()
  const attempts = listAttemptsForUser(user.id)

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-medium uppercase tracking-wide text-primary">Attempt history</p>
        <h1 className="text-3xl font-semibold">Your reading attempts</h1>
        <p className="mt-2 max-w-2xl text-default-500">
          Review previous tests, scores, completion status, and time spent.
        </p>
      </div>

      {attempts.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-default-500">No attempts yet. Start a reading test from the dashboard.</CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {attempts.map((attempt) => (
            <Link href={`/history/${attempt.id}`} key={attempt.id}>
              <Card className="transition hover:-translate-y-0.5 hover:shadow-md">
                <CardHeader className="flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-sm font-medium uppercase tracking-wide text-default-500">{attempt.book}</p>
                    <h2 className="text-xl font-semibold">{attempt.testId}</h2>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Chip color={attempt.status === 'completed' ? 'success' : attempt.status === 'expired' ? 'warning' : 'default'} variant="soft">
                      {attempt.status.replace('_', ' ')}
                    </Chip>
                    <Chip variant="soft">
                      {attempt.score === null ? 'Unscored' : `${attempt.score}/${attempt.total}`}
                    </Chip>
                  </div>
                </CardHeader>
                <CardContent className="grid gap-3 text-sm text-default-600 sm:grid-cols-3">
                  <p><span className="font-medium text-foreground">Started:</span> {formatDate(attempt.startedAt)}</p>
                  <p><span className="font-medium text-foreground">Completed:</span> {formatDate(attempt.completedAt)}</p>
                  <p><span className="font-medium text-foreground">Duration:</span> {formatDuration(attempt.startedAt, attempt.completedAt)}</p>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
