import type { ReadingTest, ScoreDetail, ScoreResult } from './types'

function normalizeAnswer(value: string) {
  return value.trim().toLowerCase().replace(/\s+/g, ' ')
}

function collectCorrectAnswers(test: ReadingTest) {
  const answers: Record<string, string> = {}

  for (const passage of test.passages) {
    for (const section of passage.questions) {
      for (const item of section.items || []) answers[String(item.number)] = item.answer
      for (const statement of section.statements || []) answers[String(statement.number)] = statement.answer
    }
  }

  return answers
}

export function scoreAnswers(test: ReadingTest, answers: Record<string, string>): ScoreResult {
  const correctAnswers = collectCorrectAnswers(test)
  const details: Record<string, ScoreDetail> = {}
  let score = 0

  for (const [questionNumber, correctAnswer] of Object.entries(correctAnswers)) {
    const userAnswer = answers[questionNumber] || ''
    const correct = normalizeAnswer(userAnswer) === normalizeAnswer(correctAnswer)
    if (correct) score += 1

    details[questionNumber] = { correct, userAnswer, correctAnswer }
  }

  return { score, total: Object.keys(correctAnswers).length, details }
}
