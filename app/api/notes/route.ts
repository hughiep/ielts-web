import { NextRequest, NextResponse } from 'next/server'

import { requireCurrentUser } from '@/modules/auth/current-user'
import { createNote, listNotes } from '@/modules/personalization/repository'

interface NoteBody {
  book?: unknown
  testId?: unknown
  passageId?: unknown
  questionNumber?: unknown
  text?: unknown
}

function parseOptionalNumber(value: string | null) {
  if (value === null || value === '') return undefined
  const number = Number(value)
  return Number.isInteger(number) ? number : null
}

export async function GET(request: NextRequest) {
  const user = await requireCurrentUser()
  const { searchParams } = new URL(request.url)
  const book = searchParams.get('book')
  const testId = searchParams.get('testId')
  const passageId = parseOptionalNumber(searchParams.get('passageId'))

  if (!book || !testId || passageId === null) {
    return NextResponse.json({ error: 'Invalid request query' }, { status: 400 })
  }

  return NextResponse.json(listNotes({ userId: user.id, book, testId, passageId }))
}

export async function POST(request: NextRequest) {
  const user = await requireCurrentUser()
  const body = (await request.json()) as NoteBody
  const passageId = body.passageId
  const questionNumber = body.questionNumber

  if (
    typeof body.book !== 'string' ||
    typeof body.testId !== 'string' ||
    !Number.isInteger(passageId) ||
    (questionNumber !== undefined && questionNumber !== null && !Number.isInteger(questionNumber)) ||
    typeof body.text !== 'string' ||
    !body.text.trim()
  ) {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 })
  }

  return NextResponse.json(
    createNote({
      userId: user.id,
      book: body.book,
      testId: body.testId,
      passageId: passageId as number,
      questionNumber: questionNumber === undefined ? null : questionNumber as number | null,
      text: body.text.trim(),
    }),
    { status: 201 },
  )
}
