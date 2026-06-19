import { redirect } from 'next/navigation'

import { getGoogleAuthUrl } from '@/modules/auth/google'

export function GET() {
  redirect(getGoogleAuthUrl())
}
