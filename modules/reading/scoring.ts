import type { QuestionSection, ReadingTest, ScoreDetail, ScoreResult } from './types'

function normalizeAnswer(value: string) {
  return value.trim().toLowerCase().replace(/\s+/g, ' ')
}

function getRangeStart(range: string) {
  const [start] = range.split('-')
  const value = Number(start)

  return Number.isFinite(value) ? value : 0
}

function getItemNumber(section: QuestionSection, index: number) {
  const number = section.items?.[index]?.number

  return typeof number === 'number' ? number : getRangeStart(section.range) + index
}

function collectCorrectAnswers(test: ReadingTest) {
  const answers: Record<string, string> = {}

  for (const passage of test.passages) {
    for (const section of passage.questions) {
      for (const [index, item] of (section.items || []).entries()) answers[String(getItemNumber(section, index))] = item.answer
      for (const statement of section.statements || []) answers[String(statement.number)] = statement.answer
      Object.assign(answers, section.answers)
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
