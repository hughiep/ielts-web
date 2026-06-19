import type { ScoreDetail } from '@/modules/reading/types'

export type AttemptStatus = 'in_progress' | 'completed' | 'expired'

export interface AttemptRecord {
  id: string
  userId: string
  book: string
  testId: string
  status: AttemptStatus
  score: number | null
  total: number
  answers: Record<string, string> | null
  details: Record<string, ScoreDetail> | null
  startedAt: string
  completedAt: string | null
  timeLimit: number
}

export interface StartAttemptInput {
  userId: string
  book: string
  testId: string
  timeLimit: number
}

export interface SubmitAttemptInput {
  userId: string
  attemptId: string
  answers: Record<string, string>
}

export interface AttemptSummary {
  id: string
  book: string
  testId: string
  status: AttemptStatus
  score: number | null
  total: number
  startedAt: string
  completedAt: string | null
  timeLimit: number
}

export type CompletedAttempt = AttemptRecord & {
  status: 'completed' | 'expired'
  score: number
  answers: Record<string, string>
  details: Record<string, ScoreDetail>
  completedAt: string
}
