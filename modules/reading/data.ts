import 'server-only'

import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

import type { BookSummary, QuestionItem, QuestionSection, ReadingBook, ReadingTest, StatementItem, TestSummary } from './types'

let cache: ReadingBook[] | null = null

const titleFromId = (id: string) => id.replace(/-/g, ' ')

function dataDir() {
  return process.env.READING_DATA_DIR || '../reading/data'
}

function normalizeWhitespace(value: string) {
  return value.replace(/\s+/g, ' ').trim()
}

export function normalizePassageText(value: string) {
  return value
    .split(/\n{2,}/)
    .map((paragraph) => normalizeWhitespace(paragraph))
    .filter(Boolean)
    .join('\n\n')
}

function findTextIndex(haystack: string, needle: string) {
  const normalizedNeedle = normalizeWhitespace(needle)
  if (!normalizedNeedle) return -1

  return normalizeWhitespace(haystack).indexOf(normalizedNeedle)
}

function recoverMissingStatementText(instruction: string, statements: StatementItem[]) {
  return statements.map((statement, index) => {
    if (statement.text.trim()) return statement

    const previous = statements.slice(0, index).findLast((item) => item.text.trim())
    const next = statements.slice(index + 1).find((item) => item.text.trim())

    if (!previous || !next) return statement

    const normalizedInstruction = normalizeWhitespace(instruction)
    const previousText = normalizeWhitespace(previous.text)
    const nextText = normalizeWhitespace(next.text)
    const previousIndex = normalizedInstruction.indexOf(previousText)
    const nextIndex = normalizedInstruction.indexOf(nextText)

    if (previousIndex === -1 || nextIndex === -1 || nextIndex <= previousIndex) return statement

    const recovered = normalizedInstruction.slice(previousIndex + previousText.length, nextIndex).trim()

    return recovered ? { ...statement, text: recovered } : statement
  })
}

function firstQuestionTextIndex(section: QuestionSection) {
  const candidates = [
    ...(section.statements || []).map((statement) => statement.text),
    ...(section.items || []).map((item) => item.text || ''),
  ]
    .map((value) => normalizeWhitespace(value.replace(/\.\.\.|\(\d+\)/g, ' ')))
    .filter((value) => value.length >= 12)

  const indexes = candidates
    .map((candidate) => findTextIndex(section.instruction, candidate))
    .filter((index) => index > 0)

  return indexes.length ? Math.min(...indexes) : -1
}

function cleanInstruction(section: QuestionSection) {
  const questionTextIndex = firstQuestionTextIndex(section)
  const headingIndex = section.type.includes('COMPLETION')
    ? section.instruction.search(/\s[A-Z][A-Z\s-]{8,}\s+[A-Z][a-z]/)
    : -1
  const indexes = [questionTextIndex, headingIndex].filter((index) => index > 0)
  const cutIndex = indexes.length ? Math.min(...indexes) : -1
  const instruction = cutIndex > 0 ? section.instruction.slice(0, cutIndex) : section.instruction

  return normalizeWhitespace(instruction)
    .replace(/\s+(?:Question|Reading)\s*$/i, '')
    .trim()
}

function normalizeItem(item: QuestionItem): QuestionItem {
  return {
    ...item,
    text: item.text ? normalizeWhitespace(item.text) : item.text,
  }
}

function normalizeSection(section: QuestionSection): QuestionSection {
  const statements = section.statements ? recoverMissingStatementText(section.instruction, section.statements) : undefined

  return {
    ...section,
    instruction: cleanInstruction({ ...section, statements }),
    items: section.items?.map(normalizeItem),
    statements: statements?.map((statement) => ({ ...statement, text: normalizeWhitespace(statement.text) })),
  }
}

function normalizeBook(book: ReadingBook): ReadingBook {
  return {
    ...book,
    tests: book.tests.map((test) => ({
      ...test,
      passages: test.passages.map((passage) => ({
        ...passage,
        text: normalizePassageText(passage.text),
        questions: passage.questions.map(normalizeSection),
      })),
    })),
  }
}

function loadBooks() {
  if (process.env.NODE_ENV === 'production' && cache) return cache

  const books = readdirSync(dataDir())
    .filter((file) => file.endsWith('.json'))
    .map((file) => normalizeBook(JSON.parse(readFileSync(join(dataDir(), file), 'utf8')) as ReadingBook))

  if (process.env.NODE_ENV === 'production') cache = books
  return books
}

export function getBooks(): BookSummary[] {
  return loadBooks().map((book) => ({ id: book.book, title: titleFromId(book.book) }))
}

export function getTests(bookId: string): TestSummary[] {
  const book = loadBooks().find((item) => item.book === bookId)
  if (!book) throw new Error(`Book not found: ${bookId}`)

  return book.tests.map((test) => ({ id: test.test, title: test.test }))
}

export function getTestData(bookId: string, testId: string): ReadingTest {
  const book = loadBooks().find((item) => item.book === bookId)
  if (!book) throw new Error(`Book not found: ${bookId}`)

  const test = book.tests.find((item) => item.test === testId)
  if (!test) throw new Error(`Test not found: ${testId}`)

  return test
}

export function getTotalQuestions(test: ReadingTest) {
  return test.passages.reduce((total, passage) => {
    return total + passage.questions.reduce((sum, section) => {
      return sum + (section.items?.length || 0) + (section.statements?.length || 0)
    }, 0)
  }, 0)
}
