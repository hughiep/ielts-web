import { NextRequest, NextResponse } from 'next/server'

import { requireCurrentUser } from '@/modules/auth/current-user'
import { deleteBookmark } from '@/modules/personalization/repository'

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await requireCurrentUser()
  const { id } = await params
  deleteBookmark(user.id, id)
  return new NextResponse(null, { status: 204 })
}
