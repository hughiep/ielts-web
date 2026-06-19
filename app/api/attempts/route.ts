import { NextResponse } from 'next/server'

import { requireCurrentUser } from '@/modules/auth/current-user'
import { listAttemptsForUser } from '@/modules/attempts/service'

export async function GET() {
  const user = await requireCurrentUser()
  return NextResponse.json(listAttemptsForUser(user.id))
}
