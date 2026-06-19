import 'server-only'

import { redirect } from 'next/navigation'

import { readSessionCookie, verifySession } from './session'

export async function getCurrentUser() {
  const token = await readSessionCookie()
  if (!token) return null
  return verifySession(token)
}

export async function requireCurrentUser() {
  const user = await getCurrentUser()
  if (!user) redirect('/login')
  return user
}
