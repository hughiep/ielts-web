import { existsSync, rmSync } from 'node:fs'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

const testDb = './data/test-attempts.sqlite'

describe('attempt service', () => {
  beforeEach(() => {
    process.env.DATABASE_PATH = testDb
    process.env.READING_DATA_DIR = '../reading/data'
    if (existsSync(testDb)) rmSync(testDb)
  })

  afterEach(() => {
    if (existsSync(testDb)) rmSync(testDb)
  })

  it('starts and submits a timed attempt', async () => {
    const { getDb } = await import('../modules/shared/db/client')
    const { startAttempt, submitAttempt } = await import(
      '../modules/attempts/service'
    )

    getDb()
      .prepare(
        'INSERT INTO users (id, email, name, avatar) VALUES (?, ?, ?, ?)',
      )
      .run('user-1', 'reader@example.com', 'Reader', null)

    const attempt = startAttempt({
      userId: 'user-1',
      book: 'Cambridge-IELTS-1',
      testId: 'Practice Test 1',
      timeLimit: 3600,
    })

    expect(attempt.status).toBe('in_progress')
    expect(attempt.total).toBeGreaterThan(0)

    const completed = submitAttempt({
      userId: 'user-1',
      attemptId: attempt.id,
      answers: { '1': 'preserve' },
    })

    expect(completed.status).toBe('completed')
    expect(completed.score).toBe(1)
    expect(completed.details['1']?.correct).toBe(true)
  })
})
