import type { ScoreDetail } from '@/modules/reading/types'

import { getDb } from '../shared/db/client'
import { readJson, writeJson } from '../shared/db/json'

import type {
  AttemptRecord,
  AttemptStatus,
  AttemptSummary,
  CompletedAttempt,
  StartAttemptInput,
} from './types'

interface AttemptRow {
  id: string
  user_id: string
  book: string
  test_id: string
  status: AttemptStatus
  score: number | null
  total: number
  answers: string | null
  details: string | null
  started_at: string
  completed_at: string | null
  time_limit: number
}

function toAttemptRecord(row: AttemptRow): AttemptRecord {
  return {
    id: row.id,
    userId: row.user_id,
    book: row.book,
    testId: row.test_id,
    status: row.status,
    score: row.score,
    total: row.total,
    answers: readJson<Record<string, string> | null>(row.answers, null),
    details: readJson<Record<string, ScoreDetail> | null>(row.details, null),
    startedAt: row.started_at,
    completedAt: row.completed_at,
    timeLimit: row.time_limit,
  }
}

function toAttemptSummary(row: AttemptRow): AttemptSummary {
  return {
    id: row.id,
    book: row.book,
    testId: row.test_id,
    status: row.status,
    score: row.score,
    total: row.total,
    startedAt: row.started_at,
    completedAt: row.completed_at,
    timeLimit: row.time_limit,
  }
}

export function findActiveAttempt(
  userId: string,
  book: string,
  testId: string,
): AttemptRecord | null {
  const row = getDb()
    .prepare(
      `SELECT * FROM attempts
       WHERE user_id = ? AND book = ? AND test_id = ? AND status = 'in_progress'
       ORDER BY started_at DESC
       LIMIT 1`,
    )
    .get(userId, book, testId) as AttemptRow | undefined

  return row ? toAttemptRecord(row) : null
}

export function createAttempt(
  input: StartAttemptInput & { id: string; total: number; startedAt: string },
): AttemptRecord {
  getDb()
    .prepare(
      `INSERT INTO attempts (id, user_id, book, test_id, status, score, total, answers, details, started_at, completed_at, time_limit)
       VALUES (?, ?, ?, ?, 'in_progress', NULL, ?, NULL, NULL, ?, NULL, ?)`,
    )
    .run(
      input.id,
      input.userId,
      input.book,
      input.testId,
      input.total,
      input.startedAt,
      input.timeLimit,
    )

  return {
    id: input.id,
    userId: input.userId,
    book: input.book,
    testId: input.testId,
    status: 'in_progress',
    score: null,
    total: input.total,
    answers: null,
    details: null,
    startedAt: input.startedAt,
    completedAt: null,
    timeLimit: input.timeLimit,
  }
}

export function findAttemptById(
  userId: string,
  attemptId: string,
): AttemptRecord | null {
  const row = getDb()
    .prepare('SELECT * FROM attempts WHERE user_id = ? AND id = ?')
    .get(userId, attemptId) as AttemptRow | undefined

  return row ? toAttemptRecord(row) : null
}

export function completeAttempt(input: {
  userId: string
  attemptId: string
  status: 'completed' | 'expired'
  score: number
  answers: Record<string, string>
  details: Record<string, ScoreDetail>
  completedAt: string
}): CompletedAttempt {
  const db = getDb()
  const row = db
    .prepare(
      `UPDATE attempts
       SET status = ?, score = ?, answers = ?, details = ?, completed_at = ?
       WHERE user_id = ? AND id = ?
       RETURNING *`,
    )
    .get(
      input.status,
      input.score,
      writeJson(input.answers),
      writeJson(input.details),
      input.completedAt,
      input.userId,
      input.attemptId,
    ) as AttemptRow | undefined

  if (!row) throw new Error('Attempt not found')
  return toAttemptRecord(row) as CompletedAttempt
}

export function listAttempts(userId: string): AttemptSummary[] {
  return getDb()
    .prepare(
      `SELECT * FROM attempts
       WHERE user_id = ?
       ORDER BY COALESCE(completed_at, started_at) DESC`,
    )
    .all(userId)
    .map((row) => toAttemptSummary(row as AttemptRow))
}
