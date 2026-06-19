import 'server-only'

import { SignJWT, jwtVerify } from 'jose'
import { cookies } from 'next/headers'

import type { SessionUser } from './types'

const cookieName = 'ielts_session'

function secret() {
  return new TextEncoder().encode(process.env.JWT_SECRET)
}

export async function signSession(user: SessionUser) {
  return new SignJWT({ user })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('30d')
    .sign(secret())
}

export async function verifySession(token: string): Promise<SessionUser | null> {
  try {
    const result = await jwtVerify(token, secret())
    return (result.payload.user as SessionUser) || null
  } catch {
    return null
  }
}

export async function setSessionCookie(user: SessionUser) {
  const cookieStore = await cookies()
  cookieStore.set(cookieName, await signSession(user), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
  })
}

export async function clearSessionCookie() {
  const cookieStore = await cookies()
  cookieStore.delete(cookieName)
}

export async function readSessionCookie() {
  const cookieStore = await cookies()
  return cookieStore.get(cookieName)?.value || null
}
