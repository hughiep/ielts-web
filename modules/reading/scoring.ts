import type { QuestionSection, ReadingTest, ScoreDetail, ScoreResult } from './types'

function normalizeAnswer(value: string) {
  return value.trim().toLowerCase().replace(/\s+/g, ' ')
}

function expandSlashAlternatives(value: string) {
  const parts = value.split(/\s+\/\s+/).map((part) => part.trim()).filter(Boolean)
  if (parts.length <= 1) return [value]

  const lastWords = parts[parts.length - 1].split(/\s+/)
  const suffix = lastWords.slice(1).join(' ')
  const alternatives = [...parts.slice(0, -1), lastWords[0]]

  return alternatives.map((alternative) => [alternative, suffix].filter(Boolean).join(' '))
}

function acceptedAnswers(value: string) {
  return value
    .split('//')
    .flatMap((part) => expandSlashAlternatives(part.trim()))
    .map(normalizeAnswer)
    .filter(Boolean)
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
    const correct = acceptedAnswers(correctAnswer).includes(normalizeAnswer(userAnswer))
    if (correct) score += 1

    details[questionNumber] = { correct, userAnswer, correctAnswer }
  }

  return { score, total: Object.keys(correctAnswers).length, details }
}
