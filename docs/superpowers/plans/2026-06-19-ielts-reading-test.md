# IELTS Reading Test Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the first public-ready IELTS Reading practice experience: Google OAuth login, server-rendered reading tests, timed attempts, scoring, history/review, personalization notes/bookmarks/preferences, and user insights.

**Architecture:** Next.js 16 App Router renders reading data through Server Components for low-latency initial page load. API Routes handle OAuth, attempts, scoring, notes, bookmarks, preferences, and insights. SQLite stores user-owned mutable data while reading JSON stays read-only on disk.

**Tech Stack:** Next.js 16, React 19, TypeScript, Tailwind CSS 4, HeroUI, SQLite via `better-sqlite3`, JWT via `jose`, Vitest for focused server-side unit tests.

## Global Constraints

- Follow approved spec: `docs/superpowers/specs/2026-06-19-ielts-reading-test-design.md`.
- Reading data is loaded via Server Components, not client-side API fetches.
- Reading JSON is read-only; mutable user data lives in SQLite.
- Auth supports Google OAuth first, with schema ready for more providers later.
- No localStorage draft autosave; refresh/crash loses unsubmitted answers.
- Track `started_at`, `completed_at`, `time_limit`, and `status` for history and insights.
- Use HeroUI (`@heroui/react`) for new UI components.
- Keep changes focused; commit after each task.

---

## File Structure

### Create

- `modules/shared/db/schema.sql`: SQLite schema for users, providers, attempts, preferences, notes, bookmarks.
- `modules/shared/db/client.ts`: singleton SQLite connection and schema initialization.
- `modules/shared/db/json.ts`: JSON helpers for reading/writing SQLite JSON text columns safely.
- `modules/auth/types.ts`: session and OAuth user types.
- `modules/auth/session.ts`: JWT sign/verify and cookie helpers.
- `modules/auth/google.ts`: Google OAuth URL and token/profile exchange.
- `modules/auth/current-user.ts`: server-side `getCurrentUser()` helper.
- `app/api/auth/google/route.ts`: redirects to Google OAuth.
- `app/api/auth/callback/route.ts`: handles Google callback and upserts user.
- `app/api/auth/logout/route.ts`: clears session cookie.
- `app/api/auth/me/route.ts`: returns current user.
- `modules/reading/types.ts`: TypeScript types matching `reading/DATA_STRUCTURE.md`.
- `modules/reading/data.ts`: server-only reading JSON loader and in-memory cache.
- `modules/reading/scoring.ts`: answer normalization and scoring.
- `modules/reading/components/*`: passage, test, question, review, and personalization components.
- `modules/attempts/repository.ts`: DB reads/writes for attempts.
- `modules/attempts/service.ts`: attempt start/submit/review/history business logic.
- `app/api/attempts/start/route.ts`: creates/resumes attempt metadata.
- `app/api/attempts/[id]/submit/route.ts`: scores and completes attempt.
- `app/api/attempts/[id]/route.ts`: returns one attempt.
- `app/api/attempts/route.ts`: returns attempt history.
- `modules/personalization/repository.ts`: DB reads/writes for notes/bookmarks/preferences.
- `app/api/preferences/route.ts`: get/update preferences.
- `app/api/notes/route.ts`: list/create notes.
- `app/api/notes/[id]/route.ts`: update/delete notes.
- `app/api/bookmarks/route.ts`: list/create/toggle bookmarks.
- `app/api/bookmarks/[id]/route.ts`: delete bookmark.
- `app/api/trends/route.ts`: returns insight metrics from attempts.
- `app/(auth)/login/page.tsx`: login page.
- `app/(dashboard)/layout.tsx`: protected dashboard layout.
- `app/(dashboard)/dashboard/page.tsx`: book list.
- `app/(dashboard)/dashboard/[book]/page.tsx`: test list.
- `app/(dashboard)/tests/[book]/[testId]/page.tsx`: server-rendered test page.
- `app/(dashboard)/history/page.tsx`: history.
- `app/(dashboard)/history/[attemptId]/page.tsx`: review.
- `app/(dashboard)/insights/page.tsx`: trends.
- `app/(dashboard)/bookmarks/page.tsx`: bookmarks.
- `test/reading-data.test.ts`: data loader tests.
- `test/scoring.test.ts`: scoring tests.
- `test/db-schema.test.ts`: schema boot test.
- `test/attempts.test.ts`: attempt service tests.
- `vitest.config.ts`: Vitest config.

### Modify

- `package.json`: add dependencies and test script.
- `app/layout.tsx`: wrap HeroUI/theme provider and update metadata.
- `app/globals.css`: add base theme styling if required by HeroUI/Tailwind.
- `config/env.d.ts`: add Google OAuth, JWT, database, and data directory env vars.
- `.env.development`: add local env variable names with non-secret placeholders.
- `README.md`: document setup, env vars, and run commands.

---

### Task 1: Dependencies, Environment, and Test Harness

**Files:**
- Modify: `package.json`
- Create: `vitest.config.ts`
- Modify: `config/env.d.ts`
- Modify: `.env.development`
- Modify: `README.md`

**Interfaces:**
- Produces: `pnpm test`, env vars `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `JWT_SECRET`, `DATABASE_PATH`, `READING_DATA_DIR`.

- [ ] **Step 1: Add dependencies**

Run:

```bash
pnpm add @heroui/react better-sqlite3
pnpm add -D @types/better-sqlite3 vitest
```

Expected: packages added and `pnpm-lock.yaml` updated.

- [ ] **Step 2: Add test script**

Modify `package.json` scripts to include:

```json
{
  "scripts": {
    "dev": "next dev --turbopack",
    "build": "next build",
    "start": "next start",
    "debug": "NODE_OPTIONS='--inspect' next dev --turbopack",
    "format": "prettier --write .",
    "lint": "next lint --max-warnings=0",
    "typecheck": "tsc --noEmit",
    "test": "vitest run"
  }
}
```

- [ ] **Step 3: Create Vitest config**

Create `vitest.config.ts`:

```typescript
import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    environment: 'node',
    include: ['test/**/*.test.ts'],
  },
})
```

- [ ] **Step 4: Add env typings**

Update `config/env.d.ts`:

```typescript
declare namespace NodeJS {
  interface ProcessEnv {
    NEXT_PUBLIC_APP_URL: string
    NEXT_PUBLIC_API_BASE_URL: string
    GOOGLE_CLIENT_ID: string
    GOOGLE_CLIENT_SECRET: string
    JWT_SECRET: string
    DATABASE_PATH: string
    READING_DATA_DIR: string
  }
}
```

- [ ] **Step 5: Update development env placeholders**

Update `.env.development` with non-secret placeholders:

```dotenv
# App Metadata
NEXT_PUBLIC_APP_URL=http://localhost:3000

# API
NEXT_PUBLIC_API_BASE_URL=http://localhost:3000

# Google OAuth
GOOGLE_CLIENT_ID=replace-with-google-client-id
GOOGLE_CLIENT_SECRET=replace-with-google-client-secret

# Auth
JWT_SECRET=replace-with-at-least-32-random-characters

# Persistence
DATABASE_PATH=./data/ielts.sqlite
READING_DATA_DIR=../reading/data
```

- [ ] **Step 6: Run verification**

Run:

```bash
pnpm test
pnpm typecheck
```

Expected: `pnpm test` passes with no tests found or all tests passing; `pnpm typecheck` passes.

- [ ] **Step 7: Commit**

```bash
git add package.json pnpm-lock.yaml vitest.config.ts config/env.d.ts .env.development README.md
git commit -m "chore: configure IELTS app dependencies"
```

---

### Task 2: SQLite Schema and DB Client

**Files:**
- Create: `modules/shared/db/schema.sql`
- Create: `modules/shared/db/client.ts`
- Create: `modules/shared/db/json.ts`
- Create: `test/db-schema.test.ts`

**Interfaces:**
- Produces: `getDb(): Database.Database`
- Produces: `readJson<T>(value: string | null, fallback: T): T`
- Produces: `writeJson(value: unknown): string`

- [ ] **Step 1: Write failing schema boot test**

Create `test/db-schema.test.ts`:

```typescript
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { existsSync, rmSync } from 'node:fs'

const testDb = './data/test-schema.sqlite'

describe('database schema', () => {
  beforeEach(() => {
    process.env.DATABASE_PATH = testDb
    if (existsSync(testDb)) rmSync(testDb)
  })

  afterEach(() => {
    if (existsSync(testDb)) rmSync(testDb)
  })

  it('creates all IELTS tables', async () => {
    const { getDb } = await import('../modules/shared/db/client')
    const db = getDb()

    const tables = db
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name")
      .all()
      .map((row) => (row as { name: string }).name)

    expect(tables).toEqual([
      'attempts',
      'bookmarks',
      'notes',
      'user_preferences',
      'user_providers',
      'users',
    ])
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run:

```bash
pnpm test test/db-schema.test.ts
```

Expected: FAIL because `modules/shared/db/client` does not exist.

- [ ] **Step 3: Create schema**

Create `modules/shared/db/schema.sql`:

```sql
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  name TEXT,
  avatar TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS user_providers (
  user_id TEXT NOT NULL REFERENCES users(id),
  provider TEXT NOT NULL,
  provider_id TEXT NOT NULL,
  UNIQUE(provider, provider_id)
);

CREATE TABLE IF NOT EXISTS attempts (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id),
  book TEXT NOT NULL,
  test_id TEXT NOT NULL,
  status TEXT NOT NULL CHECK(status IN ('in_progress', 'completed', 'expired')),
  score INTEGER,
  total INTEGER NOT NULL,
  answers TEXT,
  details TEXT,
  started_at TEXT NOT NULL,
  completed_at TEXT,
  time_limit INTEGER NOT NULL DEFAULT 3600
);

CREATE INDEX IF NOT EXISTS idx_attempts_user ON attempts(user_id);
CREATE INDEX IF NOT EXISTS idx_attempts_completed ON attempts(completed_at);
CREATE INDEX IF NOT EXISTS idx_attempts_active ON attempts(user_id, book, test_id, status);

CREATE TABLE IF NOT EXISTS user_preferences (
  user_id TEXT PRIMARY KEY REFERENCES users(id),
  theme TEXT NOT NULL DEFAULT 'system' CHECK(theme IN ('light', 'dark', 'system')),
  timer_enabled INTEGER NOT NULL DEFAULT 1,
  font_size TEXT NOT NULL DEFAULT 'medium' CHECK(font_size IN ('small', 'medium', 'large')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS notes (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id),
  book TEXT NOT NULL,
  test_id TEXT NOT NULL,
  passage_id INTEGER NOT NULL,
  question_number INTEGER,
  text TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_notes_user_book ON notes(user_id, book, test_id);

CREATE TABLE IF NOT EXISTS bookmarks (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id),
  book TEXT NOT NULL,
  test_id TEXT NOT NULL,
  passage_id INTEGER,
  question_number INTEGER,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(user_id, book, test_id, passage_id, question_number)
);
```

- [ ] **Step 4: Create DB client and JSON helpers**

Create `modules/shared/db/client.ts`:

```typescript
import 'server-only'

import Database from 'better-sqlite3'
import { mkdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'

let db: Database.Database | null = null

export function getDb() {
  if (db) return db

  const databasePath = process.env.DATABASE_PATH || './data/ielts.sqlite'
  mkdirSync(dirname(databasePath), { recursive: true })

  db = new Database(databasePath)
  db.pragma('journal_mode = WAL')
  db.pragma('foreign_keys = ON')

  const schema = readFileSync(join(process.cwd(), 'modules/shared/db/schema.sql'), 'utf8')
  db.exec(schema)

  return db
}
```

Create `modules/shared/db/json.ts`:

```typescript
export function readJson<T>(value: string | null, fallback: T): T {
  if (!value) return fallback
  return JSON.parse(value) as T
}

export function writeJson(value: unknown): string {
  return JSON.stringify(value)
}
```

- [ ] **Step 5: Run tests**

Run:

```bash
pnpm test test/db-schema.test.ts
```

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add modules/shared/db test/db-schema.test.ts
git commit -m "feat: add SQLite schema and client"
```

---

### Task 3: Reading Data Loader and Scoring

**Files:**
- Create: `modules/reading/types.ts`
- Create: `modules/reading/data.ts`
- Create: `modules/reading/scoring.ts`
- Create: `test/reading-data.test.ts`
- Create: `test/scoring.test.ts`

**Interfaces:**
- Produces: `getBooks(): BookSummary[]`
- Produces: `getTests(book: string): TestSummary[]`
- Produces: `getTestData(book: string, testId: string): ReadingTest`
- Produces: `scoreAnswers(test: ReadingTest, answers: Record<string, string>): ScoreResult`

- [ ] **Step 1: Write data loader test**

Create `test/reading-data.test.ts`:

```typescript
import { describe, expect, it } from 'vitest'

describe('reading data loader', () => {
  it('loads Cambridge IELTS 1 book and tests', async () => {
    process.env.READING_DATA_DIR = '../reading/data'
    const { getBooks, getTests, getTestData } = await import('../modules/reading/data')

    expect(getBooks()).toEqual([{ id: 'Cambridge-IELTS-1', title: 'Cambridge IELTS 1' }])
    expect(getTests('Cambridge-IELTS-1')).toHaveLength(4)

    const test = getTestData('Cambridge-IELTS-1', 'Practice Test 1')
    expect(test.test).toBe('Practice Test 1')
    expect(test.passages).toHaveLength(3)
  })
})
```

- [ ] **Step 2: Write scoring test**

Create `test/scoring.test.ts`:

```typescript
import { describe, expect, it } from 'vitest'
import type { ReadingTest } from '../modules/reading/types'

const testData: ReadingTest = {
  test: 'Practice Test 1',
  passages: [
    {
      passage: 1,
      title: 'Sample',
      pages: [1],
      text: 'Sample text',
      diagrams: [],
      questions: [
        {
          range: '1-2',
          type: 'SENTENCE_COMPLETION',
          instruction: 'Complete the sentences.',
          items: [
            { number: 1, text: 'A', answer: 'preserve' },
            { number: 2, text: 'B', answer: 'F' },
          ],
        },
      ],
    },
  ],
}

describe('scoreAnswers', () => {
  it('normalizes case and trims spaces', async () => {
    const { scoreAnswers } = await import('../modules/reading/scoring')
    const result = scoreAnswers(testData, { '1': ' Preserve ', '2': 'f' })

    expect(result.score).toBe(2)
    expect(result.total).toBe(2)
    expect(result.details['1']).toEqual({
      correct: true,
      userAnswer: ' Preserve ',
      correctAnswer: 'preserve',
    })
  })
})
```

- [ ] **Step 3: Run tests to verify failure**

Run:

```bash
pnpm test test/reading-data.test.ts test/scoring.test.ts
```

Expected: FAIL because reading modules do not exist.

- [ ] **Step 4: Create reading types**

Create `modules/reading/types.ts` with the shared union-friendly shape:

```typescript
export type QuestionType =
  | 'SUMMARY_COMPLETION'
  | 'TABLE_COMPLETION'
  | 'SENTENCE_COMPLETION'
  | 'FLOW_CHART'
  | 'MULTIPLE_CHOICE'
  | 'MATCHING'
  | 'HEADING_MATCH'
  | 'YNTNG'
  | 'TFNG'
  | 'DIAGRAM_LABEL'
  | 'CLASSIFICATION'
  | 'SHORT_ANSWER'

export interface QuestionItem {
  number: number
  text?: string
  answer: string
  options?: Record<string, string>
}

export interface StatementItem {
  number: number
  text: string
  answer: string
}

export interface HeadingItem {
  id: string
  text: string
}

export interface QuestionSection {
  range: string
  type: QuestionType
  instruction: string
  word_limit?: string
  source?: string
  items?: QuestionItem[]
  statements?: StatementItem[]
  options?: Array<string | { id: string; text: string }>
  headings?: HeadingItem[]
  example?: { text: string; answer: string }
}

export interface Passage {
  passage: number
  title: string
  pages: number[]
  text: string
  questions: QuestionSection[]
  diagrams: string[]
}

export interface ReadingTest {
  test: string
  passages: Passage[]
}

export interface ReadingBook {
  book: string
  tests: ReadingTest[]
  images: Record<string, string[]>
}

export interface BookSummary {
  id: string
  title: string
}

export interface TestSummary {
  id: string
  title: string
}

export interface ScoreDetail {
  correct: boolean
  userAnswer: string
  correctAnswer: string
}

export interface ScoreResult {
  score: number
  total: number
  details: Record<string, ScoreDetail>
}
```

- [ ] **Step 5: Create data loader and scorer**

Create `modules/reading/data.ts`:

```typescript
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
```

Create `modules/reading/scoring.ts`:

```typescript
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
```

- [ ] **Step 6: Run tests**

Run:

```bash
pnpm test test/reading-data.test.ts test/scoring.test.ts
```

Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add modules/reading test/reading-data.test.ts test/scoring.test.ts
git commit -m "feat: load and score reading data"
```

---

### Task 4: Google OAuth and Session Auth

**Files:**
- Create: `modules/auth/types.ts`
- Create: `modules/auth/session.ts`
- Create: `modules/auth/google.ts`
- Create: `modules/auth/current-user.ts`
- Create: `app/api/auth/google/route.ts`
- Create: `app/api/auth/callback/route.ts`
- Create: `app/api/auth/logout/route.ts`
- Create: `app/api/auth/me/route.ts`
- Create: `app/(auth)/login/page.tsx`

**Interfaces:**
- Produces: `getCurrentUser(): Promise<SessionUser | null>`
- Produces: `requireCurrentUser(): Promise<SessionUser>`

- [ ] **Step 1: Implement session types and JWT helpers**

Create `modules/auth/types.ts`:

```typescript
export interface SessionUser {
  id: string
  email: string
  name: string | null
  avatar: string | null
}

export interface GoogleProfile {
  sub: string
  email: string
  name?: string
  picture?: string
}
```

Create `modules/auth/session.ts`:

```typescript
import 'server-only'

import { SignJWT, jwtVerify } from 'jose'
import { cookies } from 'next/headers'

import type { SessionUser } from './types'

const cookieName = 'ielts_session'

function secret() {
  return new TextEncoder().encode(process.env.JWT_SECRET)
}

export async function signSession(user: SessionUser) {
  return new SignJWT({ user })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('30d')
    .sign(secret())
}

export async function verifySession(token: string): Promise<SessionUser | null> {
  try {
    const result = await jwtVerify(token, secret())
    return (result.payload.user as SessionUser) || null
  } catch {
    return null
  }
}

export async function setSessionCookie(user: SessionUser) {
  const cookieStore = await cookies()
  cookieStore.set(cookieName, await signSession(user), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
  })
}

export async function clearSessionCookie() {
  const cookieStore = await cookies()
  cookieStore.delete(cookieName)
}

export async function readSessionCookie() {
  const cookieStore = await cookies()
  return cookieStore.get(cookieName)?.value || null
}
```

- [ ] **Step 2: Implement Google OAuth helper**

Create `modules/auth/google.ts`:

```typescript
import 'server-only'

import type { GoogleProfile } from './types'

export function getGoogleAuthUrl() {
  const url = new URL('https://accounts.google.com/o/oauth2/v2/auth')
  url.searchParams.set('client_id', process.env.GOOGLE_CLIENT_ID)
  url.searchParams.set('redirect_uri', `${process.env.NEXT_PUBLIC_APP_URL}/api/auth/callback`)
  url.searchParams.set('response_type', 'code')
  url.searchParams.set('scope', 'openid email profile')
  url.searchParams.set('access_type', 'offline')
  url.searchParams.set('prompt', 'consent')
  return url.toString()
}

export async function exchangeGoogleCode(code: string): Promise<GoogleProfile> {
  const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: process.env.GOOGLE_CLIENT_ID,
      client_secret: process.env.GOOGLE_CLIENT_SECRET,
      redirect_uri: `${process.env.NEXT_PUBLIC_APP_URL}/api/auth/callback`,
      grant_type: 'authorization_code',
    }),
  })

  if (!tokenResponse.ok) throw new Error('Google token exchange failed')
  const tokenJson = (await tokenResponse.json()) as { access_token: string }

  const profileResponse = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
    headers: { Authorization: `Bearer ${tokenJson.access_token}` },
  })

  if (!profileResponse.ok) throw new Error('Google profile request failed')
  return (await profileResponse.json()) as GoogleProfile
}
```

- [ ] **Step 3: Implement current user and routes**

Create `modules/auth/current-user.ts`:

```typescript
import 'server-only'

import { redirect } from 'next/navigation'

import { readSessionCookie, verifySession } from './session'

export async function getCurrentUser() {
  const token = await readSessionCookie()
  if (!token) return null
  return verifySession(token)
}

export async function requireCurrentUser() {
  const user = await getCurrentUser()
  if (!user) redirect('/login')
  return user
}
```

Create `app/api/auth/google/route.ts`:

```typescript
import { redirect } from 'next/navigation'

import { getGoogleAuthUrl } from '@/modules/auth/google'

export function GET() {
  redirect(getGoogleAuthUrl())
}
```

Create `app/api/auth/callback/route.ts`:

```typescript
import { randomUUID } from 'node:crypto'
import { redirect } from 'next/navigation'
import { NextRequest } from 'next/server'

import { exchangeGoogleCode } from '@/modules/auth/google'
import { setSessionCookie } from '@/modules/auth/session'
import { getDb } from '@/modules/shared/db/client'

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get('code')
  if (!code) redirect('/login?error=missing_code')

  const profile = await exchangeGoogleCode(code)
  const db = getDb()
  const provider = db
    .prepare('SELECT user_id FROM user_providers WHERE provider = ? AND provider_id = ?')
    .get('google', profile.sub) as { user_id: string } | undefined

  const userId = provider?.user_id || randomUUID()

  db.transaction(() => {
    db.prepare(
      'INSERT OR IGNORE INTO users (id, email, name, avatar) VALUES (?, ?, ?, ?)',
    ).run(userId, profile.email, profile.name || null, profile.picture || null)

    db.prepare(
      'INSERT OR IGNORE INTO user_providers (user_id, provider, provider_id) VALUES (?, ?, ?)',
    ).run(userId, 'google', profile.sub)
  })()

  await setSessionCookie({
    id: userId,
    email: profile.email,
    name: profile.name || null,
    avatar: profile.picture || null,
  })

  redirect('/dashboard')
}
```

Create `app/api/auth/logout/route.ts`:

```typescript
import { NextResponse } from 'next/server'

import { clearSessionCookie } from '@/modules/auth/session'

export async function POST() {
  await clearSessionCookie()
  return NextResponse.json({ ok: true })
}
```

Create `app/api/auth/me/route.ts`:

```typescript
import { NextResponse } from 'next/server'

import { getCurrentUser } from '@/modules/auth/current-user'

export async function GET() {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  return NextResponse.json({ user })
}
```

- [ ] **Step 4: Add login page**

Create `app/(auth)/login/page.tsx`:

```typescript
import { Button, Card, CardBody, CardHeader } from '@heroui/react'

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-6">
      <Card className="w-full max-w-md">
        <CardHeader className="flex flex-col items-start gap-1">
          <h1 className="text-2xl font-semibold">IELTS Practice</h1>
          <p className="text-sm text-default-500">Sign in to track your Reading progress.</p>
        </CardHeader>
        <CardBody>
          <Button as="a" color="primary" href="/api/auth/google">
            Continue with Google
          </Button>
        </CardBody>
      </Card>
    </main>
  )
}
```

- [ ] **Step 5: Verify manually and with typecheck**

Run:

```bash
pnpm typecheck
pnpm build
```

Expected: both pass. Manual Google OAuth requires real env values.

- [ ] **Step 6: Commit**

```bash
git add modules/auth app/api/auth app/'(auth)'/login
git commit -m "feat: add Google OAuth session auth"
```

---

### Task 5: Attempt Repository and Service

**Files:**
- Create: `modules/attempts/types.ts`
- Create: `modules/attempts/repository.ts`
- Create: `modules/attempts/service.ts`
- Create: `test/attempts.test.ts`

**Interfaces:**
- Produces: `startAttempt(input: StartAttemptInput): AttemptRecord`
- Produces: `submitAttempt(input: SubmitAttemptInput): CompletedAttempt`
- Produces: `getAttemptForUser(userId: string, attemptId: string): AttemptRecord | null`
- Produces: `listAttemptsForUser(userId: string): AttemptSummary[]`

- [ ] **Step 1: Write attempt test**

Create `test/attempts.test.ts`:

```typescript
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
    const { startAttempt, submitAttempt } = await import('../modules/attempts/service')

    getDb()
      .prepare('INSERT INTO users (id, email, name, avatar) VALUES (?, ?, ?, ?)')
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
```

- [ ] **Step 2: Implement repository**

Create `modules/attempts/types.ts`:

```typescript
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
```

Create `modules/attempts/repository.ts` with these exact exported functions:

```typescript
export function findActiveAttempt(userId: string, book: string, testId: string): AttemptRecord | null
export function createAttempt(input: StartAttemptInput & { id: string; total: number; startedAt: string }): AttemptRecord
export function findAttemptById(userId: string, attemptId: string): AttemptRecord | null
export function completeAttempt(input: {
  userId: string
  attemptId: string
  status: 'completed' | 'expired'
  score: number
  answers: Record<string, string>
  details: Record<string, ScoreDetail>
  completedAt: string
}): CompletedAttempt
export function listAttempts(userId: string): AttemptSummary[]
```

- [ ] **Step 3: Implement service**

Create `modules/attempts/service.ts` exporting:

```typescript
import { randomUUID } from 'node:crypto'

import { getTestData, getTotalQuestions } from '@/modules/reading/data'
import { scoreAnswers } from '@/modules/reading/scoring'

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
```

- [ ] **Step 4: Run tests**

Run:

```bash
pnpm test test/attempts.test.ts test/scoring.test.ts
```

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add modules/attempts test/attempts.test.ts
git commit -m "feat: add timed attempt lifecycle"
```

---

### Task 6: Attempt API Routes

**Files:**
- Create: `app/api/attempts/start/route.ts`
- Create: `app/api/attempts/[id]/submit/route.ts`
- Create: `app/api/attempts/[id]/route.ts`
- Create: `app/api/attempts/route.ts`

**Interfaces:**
- Consumes: `requireCurrentUser`, `startAttempt`, `submitAttempt`, `getAttemptForUser`, `listAttemptsForUser`.

- [ ] **Step 1: Implement `POST /api/attempts/start`**

Request body:

```json
{ "book": "Cambridge-IELTS-1", "testId": "Practice Test 1", "timeLimit": 3600 }
```

Response body:

```json
{ "id": "uuid", "status": "in_progress", "startedAt": "2026-06-19T00:00:00.000Z", "timeLimit": 3600 }
```

- [ ] **Step 2: Implement `POST /api/attempts/[id]/submit`**

Request body:

```json
{ "answers": { "1": "preserve", "2": "F", "3": "chance" } }
```

Response body includes `id`, `score`, `total`, and `details`.

- [ ] **Step 3: Implement history and detail routes**

`GET /api/attempts` returns newest first. `GET /api/attempts/[id]` returns 404 for attempts not owned by current user.

- [ ] **Step 4: Verify**

Run:

```bash
pnpm typecheck
pnpm build
```

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add app/api/attempts
git commit -m "feat: expose attempt APIs"
```

---

### Task 7: Protected Layout, Dashboard, and Server-Rendered Test Pages

**Files:**
- Modify: `app/layout.tsx`
- Create: `app/(dashboard)/layout.tsx`
- Create: `app/(dashboard)/dashboard/page.tsx`
- Create: `app/(dashboard)/dashboard/[book]/page.tsx`
- Create: `app/(dashboard)/tests/[book]/[testId]/page.tsx`
- Create: `modules/reading/components/TestClient.tsx`
- Create: `modules/reading/components/PassagePanel.tsx`

**Interfaces:**
- Consumes: `requireCurrentUser`, `getBooks`, `getTests`, `getTestData`.
- Produces: first usable Reading UI route at `/tests/[book]/[testId]`.

- [ ] **Step 1: Add HeroUI provider and protected layout**

Update root layout to include HeroUI provider. Dashboard layout calls `requireCurrentUser()` and renders nav links: Dashboard, History, Insights, Bookmarks.

- [ ] **Step 2: Implement dashboard pages as Server Components**

`/dashboard` lists books. `/dashboard/[book]` lists tests.

- [ ] **Step 3: Implement test page as Server Component**

`app/(dashboard)/tests/[book]/[testId]/page.tsx` calls `getTestData(book, decodeURIComponent(testId))` and passes it to `TestClient`.

- [ ] **Step 4: Implement `TestClient`**

Client component state:

```typescript
const [answers, setAnswers] = useState<Record<number, string>>({})
const [activePassage, setActivePassage] = useState(0)
```

On mount, call `POST /api/attempts/start`. On submit, list unanswered numbers in a HeroUI modal before calling `/api/attempts/[id]/submit`.

- [ ] **Step 5: Verify**

Run:

```bash
pnpm typecheck
pnpm build
```

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add app/layout.tsx app/'(dashboard)' modules/reading/components/TestClient.tsx modules/reading/components/PassagePanel.tsx
git commit -m "feat: add reading dashboard and test pages"
```

---

### Task 8: Question Rendering Components

**Files:**
- Create: `modules/reading/components/questions/QuestionRenderer.tsx`
- Create: `modules/reading/components/questions/ChoiceQuestion.tsx`
- Create: `modules/reading/components/questions/TextQuestion.tsx`
- Create: `modules/reading/components/questions/MatchingQuestion.tsx`
- Create: `modules/reading/components/questions/StatementQuestion.tsx`
- Create: `modules/reading/components/questions/DiagramQuestion.tsx`

**Interfaces:**
- Produces: `QuestionRenderer` with props `{ section, answers, onAnswer, disabled? }`.

- [ ] **Step 1: Implement shared props**

Use this interface:

```typescript
import type { QuestionSection } from '@/modules/reading/types'

export interface QuestionUIProps {
  section: QuestionSection
  answers: Record<number, string>
  onAnswer: (questionNumber: number, value: string) => void
  disabled?: boolean
}
```

- [ ] **Step 2: Implement renderer mapping**

Map `SUMMARY_COMPLETION`, `TABLE_COMPLETION`, `SENTENCE_COMPLETION`, `FLOW_CHART`, `DIAGRAM_LABEL`, `SHORT_ANSWER` to text/select components; map `MULTIPLE_CHOICE`, `YNTNG`, `TFNG`, `MATCHING`, `HEADING_MATCH`, `CLASSIFICATION` to choice/dropdown components.

- [ ] **Step 3: Wire into test page**

Render each `passage.questions` with `QuestionRenderer`.

- [ ] **Step 4: Verify**

Run:

```bash
pnpm typecheck
pnpm build
```

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add modules/reading/components/questions modules/reading/components
git commit -m "feat: render reading question types"
```

---

### Task 9: History, Review, and Insights

**Files:**
- Create: `app/(dashboard)/history/page.tsx`
- Create: `app/(dashboard)/history/[attemptId]/page.tsx`
- Create: `app/(dashboard)/insights/page.tsx`
- Create: `app/api/trends/route.ts`
- Create: `modules/reading/components/AttemptReview.tsx`

**Interfaces:**
- Consumes: attempt APIs and reading data loader.
- Produces: history list, review page, and score trend data.

- [ ] **Step 1: Implement history page**

Server Component lists current user's attempts with test, score, status, started/completed time, and duration.

- [ ] **Step 2: Implement review page**

Fetch attempt by id, load original test data, render `AttemptReview` with correct/wrong highlighting.

- [ ] **Step 3: Implement trends route and page**

`GET /api/trends` returns:

```json
{
  "attempts": [{ "completedAt": "2026-06-19T00:00:00.000Z", "score": 35, "total": 40 }],
  "averageScore": 32,
  "bestScore": 38
}
```

- [ ] **Step 4: Verify**

Run:

```bash
pnpm typecheck
pnpm build
```

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add app/'(dashboard)'/history app/'(dashboard)'/insights app/api/trends modules/reading/components/AttemptReview.tsx
git commit -m "feat: add reading history review and insights"
```

---

### Task 10: Personalization APIs and UI

**Files:**
- Create: `modules/personalization/repository.ts`
- Create: `app/api/preferences/route.ts`
- Create: `app/api/notes/route.ts`
- Create: `app/api/notes/[id]/route.ts`
- Create: `app/api/bookmarks/route.ts`
- Create: `app/api/bookmarks/[id]/route.ts`
- Create: `app/(dashboard)/bookmarks/page.tsx`
- Create: `modules/reading/components/NotesPanel.tsx`
- Create: `modules/reading/components/BookmarkButton.tsx`

**Interfaces:**
- Produces private per-user notes, bookmarks, and preferences.

- [ ] **Step 1: Implement repository**

Create `modules/personalization/repository.ts` with these exported types and functions:

```typescript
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

export function getPreferences(userId: string): UserPreferences
export function updatePreferences(userId: string, input: Partial<Pick<UserPreferences, 'theme' | 'timerEnabled' | 'fontSize'>>): UserPreferences
export function listNotes(input: { userId: string; book: string; testId: string; passageId?: number }): NoteRecord[]
export function createNote(input: Omit<NoteRecord, 'id' | 'createdAt' | 'updatedAt'>): NoteRecord
export function updateNote(userId: string, id: string, text: string): NoteRecord
export function deleteNote(userId: string, id: string): void
export function listBookmarks(userId: string): BookmarkRecord[]
export function toggleBookmark(input: Omit<BookmarkRecord, 'id' | 'createdAt'>): BookmarkRecord | null
export function deleteBookmark(userId: string, id: string): void
```

- [ ] **Step 2: Implement API routes**

Every route calls `requireCurrentUser()` and passes only `user.id` to repository functions.

`GET /api/preferences` response:

```json
{ "theme": "system", "timerEnabled": true, "fontSize": "medium" }
```

`PUT /api/preferences` request:

```json
{ "theme": "dark", "timerEnabled": true, "fontSize": "large" }
```

`POST /api/notes` request:

```json
{
  "book": "Cambridge-IELTS-1",
  "testId": "Practice Test 1",
  "passageId": 1,
  "questionNumber": 3,
  "text": "Review matching strategy here."
}
```

`POST /api/bookmarks` request:

```json
{
  "book": "Cambridge-IELTS-1",
  "testId": "Practice Test 1",
  "passageId": 1,
  "questionNumber": 3
}
```

- [ ] **Step 3: Implement UI integration**

Create `modules/reading/components/BookmarkButton.tsx` as a Client Component with props:

```typescript
interface BookmarkButtonProps {
  book: string
  testId: string
  passageId: number | null
  questionNumber: number | null
}
```

Create `modules/reading/components/NotesPanel.tsx` as a Client Component with props:

```typescript
interface NotesPanelProps {
  book: string
  testId: string
  passageId: number
  questionNumber?: number
}
```

Add `BookmarkButton` near passage/question headers. Add `NotesPanel` to review screens and passage-level side panels. Create `/bookmarks` as a Server Component that lists `listBookmarks(user.id)` and links each row to `/tests/[book]/[testId]`.

- [ ] **Step 4: Verify**

Run:

```bash
pnpm typecheck
pnpm build
```

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add modules/personalization app/api/preferences app/api/notes app/api/bookmarks app/'(dashboard)'/bookmarks modules/reading/components/NotesPanel.tsx modules/reading/components/BookmarkButton.tsx
git commit -m "feat: add reading personalization"
```

---

### Task 11: Final QA, Documentation, and Production Checks

**Files:**
- Modify: `README.md`
- Modify: `docs/superpowers/plans/2026-06-19-ielts-reading-test.md` if execution notes need clarification.

**Interfaces:**
- Produces: documented local setup and verified build.

- [x] **Step 1: Update README**

Document env vars, Google OAuth callback URL, data directory requirement, SQLite path, and commands:

```bash
pnpm install
pnpm test
pnpm typecheck
pnpm build
pnpm dev
```

- [x] **Step 2: Run full checks**

Run:

```bash
pnpm test
pnpm typecheck
pnpm build
```

Expected: all pass.

- [x] **Step 3: Manual smoke test**

Run:

```bash
pnpm dev
```

Manual checks:
- Login page renders.
- Google OAuth redirects when env vars are valid.
- Dashboard lists Cambridge IELTS 1.
- Practice Test 1 opens without client data fetch for passages.
- Submitting unanswered questions shows the confirmation modal with question numbers.
- Completed attempt appears in history.
- Review shows correct/wrong answers.
- Notes/bookmarks/preferences work for current user only.

Execution notes:
- `pnpm test`, `pnpm typecheck`, and `pnpm build` passed on 2026-06-19.
- `pnpm dev` smoke verified `/login` renders, `/api/auth/google` redirects to Google with the documented callback URL, and unauthenticated `/dashboard` redirects to `/login`.
- Authenticated dashboard, test submission, history/review, and user-only notes/bookmarks/preferences were not fully browser-smoked because this environment has no real Google OAuth credentials or interactive browser session.

- [x] **Step 4: Commit**

```bash
git add README.md docs/superpowers/plans/2026-06-19-ielts-reading-test.md
git commit -m "docs: document IELTS reading setup"
```

---

## Self-Review

### Spec coverage

- Google OAuth only now, provider-ready schema later: Task 4.
- Server Components for reading data: Tasks 3 and 7.
- SQLite users, providers, attempts, preferences, notes, bookmarks: Task 2.
- Attempt lifecycle with server-authoritative time and no draft autosave: Tasks 5 and 6.
- Reading test UI and question types: Tasks 7 and 8.
- Submit confirmation with unanswered question numbers: Task 7.
- History and review: Task 9.
- Personalization notes, bookmarks, theme, timer/font preferences: Task 10.
- Trends over time from attempts: Task 9.
- HeroUI: Tasks 1, 4, 7, 8, 10.

### Placeholder scan

- Placeholder scan completed: none found.
- Steps that reference route implementation include concrete request/response shapes and file paths.

### Type consistency

- `ReadingTest`, `QuestionSection`, `ScoreResult`, and attempt service names are introduced before use.
- Attempt APIs use `/api/attempts/start` and `/api/attempts/[id]/submit` consistently.
- Personalization API names match the approved spec.

---

## Execution Handoff

Plan complete and saved to `docs/superpowers/plans/2026-06-19-ielts-reading-test.md`. Two execution options:

1. **Subagent-Driven (recommended)** - dispatch a fresh subagent per task, review between tasks, fast iteration
2. **Inline Execution** - execute tasks in this session with checkpoints for review

Which approach?
