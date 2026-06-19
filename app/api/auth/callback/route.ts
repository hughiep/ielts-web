import { randomUUID } from 'node:crypto'
import { redirect } from 'next/navigation'
import { NextRequest } from 'next/server'

import { exchangeGoogleCode } from '@/modules/auth/google'
import { setSessionCookie } from '@/modules/auth/session'
import { getDb } from '@/modules/shared/db/client'

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get('code')
  if (!code) redirect('/login?error=missing_code')

  const profile = await exchangeGoogleCode(code)
  const db = getDb()
  const provider = db
    .prepare('SELECT user_id FROM user_providers WHERE provider = ? AND provider_id = ?')
    .get('google', profile.sub) as { user_id: string } | undefined

  const userId = provider?.user_id || randomUUID()

  db.transaction(() => {
    db.prepare('INSERT OR IGNORE INTO users (id, email, name, avatar) VALUES (?, ?, ?, ?)').run(
      userId,
      profile.email,
      profile.name || null,
      profile.picture || null,
    )

    db.prepare(
      'INSERT OR IGNORE INTO user_providers (user_id, provider, provider_id) VALUES (?, ?, ?)',
    ).run(userId, 'google', profile.sub)
  })()

  await setSessionCookie({
    id: userId,
    email: profile.email,
    name: profile.name || null,
    avatar: profile.picture || null,
  })

  redirect('/dashboard')
}
