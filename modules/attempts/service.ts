import { randomUUID } from 'node:crypto'

import { getTestData, getTotalQuestions } from '../reading/data'
import { scoreAnswers } from '../reading/scoring'

import {
  completeAttempt,
  createAttempt,
  findActiveAttempt,
  findAttemptById,
  listAttempts,
} from './repository'
import type { StartAttemptInput, SubmitAttemptInput } from './types'

export function startAttempt(input: StartAttemptInput) {
  const active = findActiveAttempt(input.userId, input.book, input.testId)
  if (active) return active

  const test = getTestData(input.book, input.testId)
  return createAttempt({
    ...input,
    id: randomUUID(),
    total: getTotalQuestions(test),
    startedAt: new Date().toISOString(),
  })
}

export function submitAttempt(input: SubmitAttemptInput) {
  const attempt = findAttemptById(input.userId, input.attemptId)
  if (!attempt) throw new Error('Attempt not found')

  const test = getTestData(attempt.book, attempt.testId)
  const result = scoreAnswers(test, input.answers)
  const completedAt = new Date().toISOString()
  const elapsedMs = Date.parse(completedAt) - Date.parse(attempt.startedAt)
  const status = elapsedMs > attempt.timeLimit * 1000 ? 'expired' : 'completed'

  return completeAttempt({
    userId: input.userId,
    attemptId: input.attemptId,
    status,
    score: result.score,
    answers: input.answers,
    details: result.details,
    completedAt,
  })
}

export function getAttemptForUser(userId: string, attemptId: string) {
  return findAttemptById(userId, attemptId)
}

export function listAttemptsForUser(userId: string) {
  return listAttempts(userId)
}
