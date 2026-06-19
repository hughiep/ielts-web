import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { existsSync, rmSync } from 'node:fs'

const testDb = './data/test-schema.sqlite'

describe('database schema', () => {
  beforeEach(() => {
    process.env.DATABASE_PATH = testDb
    if (existsSync(testDb)) rmSync(testDb)
  })

  afterEach(() => {
    if (existsSync(testDb)) rmSync(testDb)
  })

  it('creates all IELTS tables', async () => {
    const { getDb } = await import('../modules/shared/db/client')
    const db = getDb()

    const tables = db
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name")
      .all()
      .map((row) => (row as { name: string }).name)

    expect(tables).toEqual([
      'attempts',
      'bookmarks',
      'notes',
      'user_preferences',
      'user_providers',
      'users',
    ])
  })
})
