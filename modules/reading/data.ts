import 'server-only'

import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

import type { BookSummary, ReadingBook, ReadingTest, TestSummary } from './types'

let cache: ReadingBook[] | null = null

const titleFromId = (id: string) => id.replace(/-/g, ' ')

function dataDir() {
  return process.env.READING_DATA_DIR || '../reading/data'
}

function loadBooks() {
  if (process.env.NODE_ENV === 'production' && cache) return cache

  const books = readdirSync(dataDir())
    .filter((file) => file.endsWith('.json'))
    .map((file) => JSON.parse(readFileSync(join(dataDir(), file), 'utf8')) as ReadingBook)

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
