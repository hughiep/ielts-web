import { NextRequest, NextResponse } from 'next/server'

import { requireCurrentUser } from '@/modules/auth/current-user'
import { getPreferences, updatePreferences, type UserPreferences } from '@/modules/personalization/repository'

function responseBody(preferences: UserPreferences) {
  return {
    theme: preferences.theme,
    timerEnabled: preferences.timerEnabled,
    fontSize: preferences.fontSize,
  }
}

export async function GET() {
  const user = await requireCurrentUser()
  return NextResponse.json(responseBody(getPreferences(user.id)))
}

export async function PUT(request: NextRequest) {
  const user = await requireCurrentUser()
  const body = (await request.json()) as Partial<Record<'theme' | 'timerEnabled' | 'fontSize', unknown>>

  if (
    (body.theme !== undefined && !['light', 'dark', 'system'].includes(String(body.theme))) ||
    (body.timerEnabled !== undefined && typeof body.timerEnabled !== 'boolean') ||
    (body.fontSize !== undefined && !['small', 'medium', 'large'].includes(String(body.fontSize)))
  ) {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 })
  }

  const preferences = updatePreferences(user.id, {
    theme: body.theme as UserPreferences['theme'] | undefined,
    timerEnabled: body.timerEnabled as boolean | undefined,
    fontSize: body.fontSize as UserPreferences['fontSize'] | undefined,
  })

  return NextResponse.json(responseBody(preferences))
}
