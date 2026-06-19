import { NextResponse } from 'next/server'

import { requireCurrentUser } from '@/modules/auth/current-user'
import { getAttemptForUser } from '@/modules/attempts/service'

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await requireCurrentUser()
  const { id } = await params
  const attempt = getAttemptForUser(user.id, id)

  if (!attempt) {
    return NextResponse.json({ error: 'Attempt not found' }, { status: 404 })
  }

  return NextResponse.json(attempt)
}
