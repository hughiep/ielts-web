import { NextResponse } from 'next/server'

import { listAttemptsForUser } from '@/modules/attempts/service'
import { requireCurrentUser } from '@/modules/auth/current-user'

export async function GET() {
  const user = await requireCurrentUser()
  const attempts = listAttemptsForUser(user.id)
    .filter((attempt) => attempt.completedAt && attempt.score !== null)
    .sort((a, b) => Date.parse(a.completedAt || '') - Date.parse(b.completedAt || ''))
    .map((attempt) => ({
      completedAt: attempt.completedAt,
      score: attempt.score,
      total: attempt.total,
    }))

  const averageScore = attempts.length
    ? Math.round(attempts.reduce((sum, attempt) => sum + (attempt.score || 0), 0) / attempts.length)
    : 0
  const bestScore = attempts.reduce((best, attempt) => Math.max(best, attempt.score || 0), 0)

  return NextResponse.json({ attempts, averageScore, bestScore })
}
