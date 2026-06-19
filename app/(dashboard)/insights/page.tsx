import { Card, CardContent, CardHeader } from '@heroui/react'

import { listAttemptsForUser } from '@/modules/attempts/service'
import { requireCurrentUser } from '@/modules/auth/current-user'

function completedScores(userId: string) {
  return listAttemptsForUser(userId)
    .filter((attempt) => attempt.completedAt && attempt.score !== null)
    .sort((a, b) => Date.parse(a.completedAt || '') - Date.parse(b.completedAt || ''))
}

export default async function InsightsPage() {
  const user = await requireCurrentUser()
  const attempts = completedScores(user.id)
  const averageScore = attempts.length
    ? Math.round(attempts.reduce((sum, attempt) => sum + (attempt.score || 0), 0) / attempts.length)
    : 0
  const bestScore = attempts.reduce((best, attempt) => Math.max(best, attempt.score || 0), 0)

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-medium uppercase tracking-wide text-primary">Insights</p>
        <h1 className="text-3xl font-semibold">Reading score trends</h1>
        <p className="mt-2 max-w-2xl text-default-500">Track completed attempts over time and monitor your best score.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="text-sm font-medium text-default-500">Completed attempts</CardHeader>
          <CardContent className="text-3xl font-semibold">{attempts.length}</CardContent>
        </Card>
        <Card>
          <CardHeader className="text-sm font-medium text-default-500">Average score</CardHeader>
          <CardContent className="text-3xl font-semibold">{averageScore}</CardContent>
        </Card>
        <Card>
          <CardHeader className="text-sm font-medium text-default-500">Best score</CardHeader>
          <CardContent className="text-3xl font-semibold">{bestScore}</CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex-col items-start gap-1">
          <h2 className="text-xl font-semibold">Recent trend</h2>
          <p className="text-sm text-default-500">Scores are listed chronologically from completed attempts.</p>
        </CardHeader>
        <CardContent>
          {attempts.length === 0 ? (
            <p className="text-default-500">Complete a reading test to see your trend.</p>
          ) : (
            <div className="space-y-3">
              {attempts.map((attempt) => {
                const percent = attempt.total > 0 ? Math.round(((attempt.score || 0) / attempt.total) * 100) : 0

                return (
                  <div className="space-y-1" key={attempt.id}>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                      <span className="font-medium">{attempt.book} - {attempt.testId}</span>
                      <span className="text-default-500">{attempt.score}/{attempt.total} - {new Date(attempt.completedAt || '').toLocaleDateString()}</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-default-100">
                      <div className="h-full rounded-full bg-primary" style={{ width: `${percent}%` }} />
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
