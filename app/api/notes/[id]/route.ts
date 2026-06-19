import { NextRequest, NextResponse } from 'next/server'

import { requireCurrentUser } from '@/modules/auth/current-user'
import { deleteNote, updateNote } from '@/modules/personalization/repository'

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await requireCurrentUser()
  const { id } = await params
  const body = (await request.json()) as { text?: unknown }

  if (typeof body.text !== 'string' || !body.text.trim()) {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 })
  }

  try {
    return NextResponse.json(updateNote(user.id, id, body.text.trim()))
  } catch {
    return NextResponse.json({ error: 'Note not found' }, { status: 404 })
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await requireCurrentUser()
  const { id } = await params
  deleteNote(user.id, id)
  return new NextResponse(null, { status: 204 })
}
