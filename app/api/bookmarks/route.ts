import { NextRequest, NextResponse } from 'next/server'

import { requireCurrentUser } from '@/modules/auth/current-user'
import { listBookmarks, toggleBookmark } from '@/modules/personalization/repository'

interface BookmarkBody {
  book?: unknown
  testId?: unknown
  passageId?: unknown
  questionNumber?: unknown
}

export async function GET() {
  const user = await requireCurrentUser()
  return NextResponse.json(listBookmarks(user.id))
}

export async function POST(request: NextRequest) {
  const user = await requireCurrentUser()
  const body = (await request.json()) as BookmarkBody
  const passageId = body.passageId
  const questionNumber = body.questionNumber

  if (
    typeof body.book !== 'string' ||
    typeof body.testId !== 'string' ||
    (passageId !== null && passageId !== undefined && !Number.isInteger(passageId)) ||
    (questionNumber !== null && questionNumber !== undefined && !Number.isInteger(questionNumber))
  ) {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 })
  }

  return NextResponse.json({
    bookmark: toggleBookmark({
      userId: user.id,
      book: body.book,
      testId: body.testId,
      passageId: passageId === undefined ? null : passageId as number | null,
      questionNumber: questionNumber === undefined ? null : questionNumber as number | null,
    }),
  })
}
