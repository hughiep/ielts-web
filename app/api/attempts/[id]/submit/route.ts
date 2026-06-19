import { NextRequest, NextResponse } from 'next/server'

import { requireCurrentUser } from '@/modules/auth/current-user'
import { submitAttempt } from '@/modules/attempts/service'

interface SubmitAttemptBody {
  answers?: unknown
}

function isAnswers(value: unknown): value is Record<string, string> {
  return (
    !!value &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    Object.values(value).every((answer) => typeof answer === 'string')
  )
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await requireCurrentUser()
  const { id } = await params
  const body = (await request.json()) as SubmitAttemptBody

  if (!isAnswers(body.answers)) {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 })
  }

  try {
    const attempt = submitAttempt({
      userId: user.id,
      attemptId: id,
      answers: body.answers,
    })

    return NextResponse.json({
      id: attempt.id,
      score: attempt.score,
      total: attempt.total,
      details: attempt.details,
    })
  } catch (error) {
    if (error instanceof Error && error.message === 'Attempt not found') {
      return NextResponse.json({ error: 'Attempt not found' }, { status: 404 })
    }
    throw error
  }
}
