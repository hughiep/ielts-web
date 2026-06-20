import { describe, expect, it } from 'vitest'

describe('superadmin auth helpers', () => {
  it('recognizes bootstrap superadmin emails', async () => {
    process.env.SUPERADMIN_EMAILS = 'admin@example.com,owner@example.com'

    const { isSuperAdminEmail } = await import('../modules/auth/current-user')

    expect(isSuperAdminEmail('admin@example.com')).toBe(true)
    expect(isSuperAdminEmail('reader@example.com')).toBe(false)
  })
})