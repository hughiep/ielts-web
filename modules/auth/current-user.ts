import 'server-only'

import { redirect } from 'next/navigation'

import { readSessionCookie, verifySession } from './session'

export function isSuperAdminEmail(email: string): boolean {
  return (process.env.SUPERADMIN_EMAILS || '')
    .split(',')
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean)
    .includes(email.trim().toLowerCase())
}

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

export async function requireSuperAdmin() {
  const user = await requireCurrentUser()
  if (user.role !== 'superadmin') redirect('/dashboard')
  return user as { role: 'superadmin' } & typeof user
}