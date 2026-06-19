import { randomUUID } from 'node:crypto'

import { getDb } from '@/modules/shared/db/client'

export interface UserPreferences {
  userId: string
  theme: 'light' | 'dark' | 'system'
  timerEnabled: boolean
  fontSize: 'small' | 'medium' | 'large'
  updatedAt: string
}

export interface NoteRecord {
  id: string
  userId: string
  book: string
  testId: string
  passageId: number
  questionNumber: number | null
  text: string
  createdAt: string
  updatedAt: string
}

export interface BookmarkRecord {
  id: string
  userId: string
  book: string
  testId: string
  passageId: number | null
  questionNumber: number | null
  createdAt: string
}

interface PreferencesRow {
  user_id: string
  theme: UserPreferences['theme']
  timer_enabled: number
  font_size: UserPreferences['fontSize']
  updated_at: string
}

interface NoteRow {
  id: string
  user_id: string
  book: string
  test_id: string
  passage_id: number
  question_number: number | null
  text: string
  created_at: string
  updated_at: string
}

interface BookmarkRow {
  id: string
  user_id: string
  book: string
  test_id: string
  passage_id: number | null
  question_number: number | null
  created_at: string
}

function toPreferences(row: PreferencesRow): UserPreferences {
  return {
    userId: row.user_id,
    theme: row.theme,
    timerEnabled: row.timer_enabled === 1,
    fontSize: row.font_size,
    updatedAt: row.updated_at,
  }
}

function toNote(row: NoteRow): NoteRecord {
  return {
    id: row.id,
    userId: row.user_id,
    book: row.book,
    testId: row.test_id,
    passageId: row.passage_id,
    questionNumber: row.question_number,
    text: row.text,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

function toBookmark(row: BookmarkRow): BookmarkRecord {
  return {
    id: row.id,
    userId: row.user_id,
    book: row.book,
    testId: row.test_id,
    passageId: row.passage_id,
    questionNumber: row.question_number,
    createdAt: row.created_at,
  }
}

export function getPreferences(userId: string): UserPreferences {
  const db = getDb()
  const row = db
    .prepare('SELECT * FROM user_preferences WHERE user_id = ?')
    .get(userId) as PreferencesRow | undefined

  if (row) return toPreferences(row)

  return toPreferences(
    db
      .prepare('INSERT INTO user_preferences (user_id) VALUES (?) RETURNING *')
      .get(userId) as PreferencesRow,
  )
}

export function updatePreferences(
  userId: string,
  input: Partial<Pick<UserPreferences, 'theme' | 'timerEnabled' | 'fontSize'>>,
): UserPreferences {
  getPreferences(userId)

  const current = getPreferences(userId)
  const theme = input.theme ?? current.theme
  const timerEnabled = input.timerEnabled ?? current.timerEnabled
  const fontSize = input.fontSize ?? current.fontSize

  const row = getDb()
    .prepare(
      `UPDATE user_preferences
       SET theme = ?, timer_enabled = ?, font_size = ?, updated_at = datetime('now')
       WHERE user_id = ?
       RETURNING *`,
    )
    .get(theme, timerEnabled ? 1 : 0, fontSize, userId) as PreferencesRow

  return toPreferences(row)
}

export function listNotes(input: {
  userId: string
  book: string
  testId: string
  passageId?: number
}): NoteRecord[] {
  const params: (string | number)[] = [input.userId, input.book, input.testId]
  let sql = `SELECT * FROM notes WHERE user_id = ? AND book = ? AND test_id = ?`

  if (input.passageId !== undefined) {
    sql += ' AND passage_id = ?'
    params.push(input.passageId)
  }

  sql += ' ORDER BY passage_id ASC, question_number ASC, created_at DESC'

  return getDb()
    .prepare(sql)
    .all(...params)
    .map((row) => toNote(row as NoteRow))
}

export function createNote(input: Omit<NoteRecord, 'id' | 'createdAt' | 'updatedAt'>): NoteRecord {
  const row = getDb()
    .prepare(
      `INSERT INTO notes (id, user_id, book, test_id, passage_id, question_number, text)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       RETURNING *`,
    )
    .get(
      randomUUID(),
      input.userId,
      input.book,
      input.testId,
      input.passageId,
      input.questionNumber,
      input.text,
    ) as NoteRow

  return toNote(row)
}

export function updateNote(userId: string, id: string, text: string): NoteRecord {
  const row = getDb()
    .prepare(
      `UPDATE notes
       SET text = ?, updated_at = datetime('now')
       WHERE user_id = ? AND id = ?
       RETURNING *`,
    )
    .get(text, userId, id) as NoteRow | undefined

  if (!row) throw new Error('Note not found')
  return toNote(row)
}

export function deleteNote(userId: string, id: string): void {
  getDb().prepare('DELETE FROM notes WHERE user_id = ? AND id = ?').run(userId, id)
}

export function listBookmarks(userId: string): BookmarkRecord[] {
  return getDb()
    .prepare('SELECT * FROM bookmarks WHERE user_id = ? ORDER BY created_at DESC')
    .all(userId)
    .map((row) => toBookmark(row as BookmarkRow))
}

export function toggleBookmark(input: Omit<BookmarkRecord, 'id' | 'createdAt'>): BookmarkRecord | null {
  const existing = getDb()
    .prepare(
      `SELECT * FROM bookmarks
       WHERE user_id = ? AND book = ? AND test_id = ?
         AND (passage_id = ? OR (passage_id IS NULL AND ? IS NULL))
         AND (question_number = ? OR (question_number IS NULL AND ? IS NULL))
       LIMIT 1`,
    )
    .get(
      input.userId,
      input.book,
      input.testId,
      input.passageId,
      input.passageId,
      input.questionNumber,
      input.questionNumber,
    ) as BookmarkRow | undefined

  if (existing) {
    deleteBookmark(input.userId, existing.id)
    return null
  }

  const row = getDb()
    .prepare(
      `INSERT INTO bookmarks (id, user_id, book, test_id, passage_id, question_number)
       VALUES (?, ?, ?, ?, ?, ?)
       RETURNING *`,
    )
    .get(randomUUID(), input.userId, input.book, input.testId, input.passageId, input.questionNumber) as BookmarkRow

  return toBookmark(row)
}

export function deleteBookmark(userId: string, id: string): void {
  getDb().prepare('DELETE FROM bookmarks WHERE user_id = ? AND id = ?').run(userId, id)
}
