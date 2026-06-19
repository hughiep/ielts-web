import { NextRequest, NextResponse } from 'next/server'

import { requireCurrentUser } from '@/modules/auth/current-user'
import { startAttempt } from '@/modules/attempts/service'

interface StartAttemptBody {
  book?: unknown
  testId?: unknown
  timeLimit?: unknown
}

export async function POST(request: NextRequest) {
  const user = await requireCurrentUser()
  const body = (await request.json()) as StartAttemptBody

  if (
    typeof body.book !== 'string' ||
    typeof body.testId !== 'string' ||
    typeof body.timeLimit !== 'number'
  ) {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 })
  }

  const attempt = startAttempt({
    userId: user.id,
    book: body.book,
    testId: body.testId,
    timeLimit: body.timeLimit,
  })

  return NextResponse.json({
    id: attempt.id,
    status: attempt.status,
    startedAt: attempt.startedAt,
    timeLimit: attempt.timeLimit,
  })
}
