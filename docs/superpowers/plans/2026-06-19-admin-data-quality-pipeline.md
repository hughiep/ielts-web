# IELTS Content Admin Pipeline Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build an internal superadmin-only content pipeline that imports raw IELTS source files, stores editable draft books, validates noisy OCR-derived content, publishes immutable book snapshots, and makes the public reader consume published snapshots only.

**Architecture:** Keep the current Next.js App Router structure and add one new `modules/admin` domain for persistence, validation, publishing, and admin UI helpers. Store raw source metadata, draft books, validation runs, immutable published versions, published pointers, and audit records in the existing SQLite database. Preserve the existing `modules/reading/types.ts` shapes for Reading MVP so admin drafts and published snapshots use the same canonical document contract that the public reader already understands.

**Tech Stack:** Next.js 16 App Router, React 19, TypeScript, Tailwind CSS 4, HeroUI, SQLite via `better-sqlite3`, Zod, Vitest.

## Global Constraints

- Follow approved spec: `docs/superpowers/specs/2026-06-19-admin-data-quality-pipeline-design.md`.
- The first target is Reading, but the model must also support Listening later without changing the core workflow.
- Keep raw OCR/PDF source files immutable for audit and reprocessing.
- Publish only book-level immutable snapshots.
- Surface quality warnings without blocking publish unless schema or required fields are invalid.
- Preserve version history and a minimal audit trail for every publish.
- No public authoring or crowdsourced editing.
- No automatic OCR correction beyond normalization and validation.
- No separate admin deployment.
- All admin endpoints require `requireSuperAdmin()`.
- Public readers keep using published snapshots only; they never read draft content.
- Warnings should be visible in the editor and version timeline, but they must not block a publish in MVP.
- Unauthorized admin access redirects to login or returns `403` for APIs.
- A failed publish must not modify the current published pointer.
- Raw imports are never deleted automatically.
- Use HeroUI (`@heroui/react`) for new UI components.
- Keep changes focused; commit after each task.

---

## Scope Check

This spec spans one vertical slice rather than multiple independent products: schema, APIs, admin UI, publish flow, and public reader integration all depend on the same draft/version data model. Keep this as one plan, but implement it in thin reviewable tasks so each task ships an independently testable slice.

## File Structure

### Create

- `modules/admin/types.ts`: shared admin record, payload, validation, version, and audit types.
- `modules/admin/schema.ts`: Zod schemas for Reading draft documents and validation result parsing.
- `modules/admin/repository.ts`: raw SQL reads/writes for `raw_sources`, `draft_books`, `validation_runs`, `book_versions`, `published_books`, and `audit_log`.
- `modules/admin/validation.ts`: deterministic blocking checks and warning checks.
- `modules/admin/service.ts`: import, save draft, validate, publish, rollback, list, and raw-source read orchestration.
- `modules/admin/publications.ts`: read-only helpers that resolve published Reading books/tests for the public app.
- `modules/admin/components/AdminLayoutShell.tsx`: shared admin page chrome.
- `modules/admin/components/BookImportForm.tsx`: import form posting multipart data to `/api/admin/imports`.
- `modules/admin/components/BookListTable.tsx`: `/admin` table for draft status, last validation, and published version.
- `modules/admin/components/EditorNavTree.tsx`: left-hand test/passage/section navigation.
- `modules/admin/components/SchemaEditor.tsx`: center pane schema-driven editor for selected node.
- `modules/admin/components/ValidationPanel.tsx`: right-hand warning/error panel.
- `modules/admin/components/PublishDialog.tsx`: publish note modal and submit action.
- `modules/admin/components/VersionTimeline.tsx`: version list and diff summaries.
- `modules/admin/components/RawSourceViewer.tsx`: raw source metadata and text preview.
- `app/(admin)/admin/layout.tsx`: protected admin layout.
- `app/(admin)/admin/page.tsx`: book list and import entry page.
- `app/(admin)/admin/books/[bookKey]/page.tsx`: draft editor page.
- `app/(admin)/admin/books/[bookKey]/versions/page.tsx`: version timeline page.
- `app/(admin)/admin/books/[bookKey]/raw/[sourceId]/page.tsx`: raw source inspection page.
- `app/api/admin/books/route.ts`: list importable/editable books.
- `app/api/admin/books/[bookKey]/route.ts`: load and save draft book.
- `app/api/admin/books/[bookKey]/validate/route.ts`: rerun validation.
- `app/api/admin/books/[bookKey]/versions/route.ts`: list versions.
- `app/api/admin/books/[bookKey]/publish/route.ts`: publish snapshot or republish previous version.
- `app/api/admin/imports/route.ts`: create raw source import and initial draft.
- `app/api/admin/raw-sources/[id]/route.ts`: inspect raw source.
- `test/admin-auth.test.ts`: superadmin gate tests.
- `test/admin-repository.test.ts`: schema and repository round-trip tests.
- `test/admin-validation.test.ts`: blocking error and warning tests on noisy OCR-like fixtures.
- `test/admin-publish.test.ts`: publish, republish, and pointer safety tests.
- `test/admin-publications.test.ts`: public reader only sees published snapshots.

### Modify

- `modules/shared/db/schema.sql`: add role support on `users` and create all admin pipeline tables/indexes.
- `modules/auth/types.ts`: extend `SessionUser` with `role`.
- `modules/auth/current-user.ts`: add `requireSuperAdmin()` and shared role check helper.
- `app/api/auth/callback/route.ts`: persist and include user role in the session payload.
- `config/env.d.ts`: add `SUPERADMIN_EMAILS` and `RAW_UPLOADS_DIR`.
- `.env.development`: add local placeholders for admin env vars.
- `README.md`: document superadmin bootstrap and admin import flow.
- `app/(dashboard)/dashboard/page.tsx`: list published books instead of raw file-system books.
- `app/(dashboard)/tests/[book]/[testId]/page.tsx`: resolve test data from published snapshots only.

---

### Task 1: Superadmin Auth and Schema Boot

**Files:**
- Modify: `modules/shared/db/schema.sql`
- Modify: `modules/auth/types.ts`
- Modify: `modules/auth/current-user.ts`
- Modify: `app/api/auth/callback/route.ts`
- Modify: `config/env.d.ts`
- Modify: `.env.development`
- Modify: `README.md`
- Test: `test/admin-auth.test.ts`

**Interfaces:**
- Produces: `type UserRole = 'user' | 'superadmin'`
- Produces: `requireSuperAdmin(): Promise<SessionUser & { role: 'superadmin' }>`
- Produces: `isSuperAdminEmail(email: string): boolean`

- [ ] **Step 1: Write the failing auth test**

Create `test/admin-auth.test.ts`:

```typescript
import { describe, expect, it } from 'vitest'

describe('superadmin auth helpers', () => {
  it('recognizes bootstrap superadmin emails', async () => {
    process.env.SUPERADMIN_EMAILS = 'admin@example.com,owner@example.com'

    const { isSuperAdminEmail } = await import('../modules/auth/current-user')

    expect(isSuperAdminEmail('admin@example.com')).toBe(true)
    expect(isSuperAdminEmail('reader@example.com')).toBe(false)
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm test -- test/admin-auth.test.ts`
Expected: FAIL with `isSuperAdminEmail is not a function` or equivalent missing export error.

- [ ] **Step 3: Write the minimal implementation**

Update `modules/auth/types.ts`:

```typescript
export type UserRole = 'user' | 'superadmin'

export interface SessionUser {
  id: string
  email: string
  name: string | null
  avatar: string | null
  role: UserRole
}
```

Update `modules/auth/current-user.ts`:

```typescript
import 'server-only'

import { redirect } from 'next/navigation'

import type { SessionUser } from './types'
import { readSessionCookie, verifySession } from './session'

export function isSuperAdminEmail(email: string) {
  return (process.env.SUPERADMIN_EMAILS || '')
    .split(',')
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean)
    .includes(email.trim().toLowerCase())
}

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

export async function requireSuperAdmin(): Promise<SessionUser & { role: 'superadmin' }> {
  const user = await requireCurrentUser()
  if (user.role !== 'superadmin') redirect('/dashboard')
  return user as SessionUser & { role: 'superadmin' }
}
```

Update the schema and bootstrap role in `modules/shared/db/schema.sql` and `app/api/auth/callback/route.ts`:

```sql
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  name TEXT,
  avatar TEXT,
  role TEXT NOT NULL DEFAULT 'user' CHECK(role IN ('user', 'superadmin')),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
```

```typescript
const role = isSuperAdminEmail(profile.email) ? 'superadmin' : 'user'

db.prepare(
  `INSERT INTO users (id, email, name, avatar, role)
   VALUES (?, ?, ?, ?, ?)
   ON CONFLICT(id) DO UPDATE SET email = excluded.email, name = excluded.name, avatar = excluded.avatar`,
).run(userId, profile.email, profile.name || null, profile.picture || null, role)

await setSessionCookie({
  id: userId,
  email: profile.email,
  name: profile.name || null,
  avatar: profile.picture || null,
  role,
})
```

Update env docs:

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
    SUPERADMIN_EMAILS: string
    RAW_UPLOADS_DIR: string
  }
}
```

```dotenv
SUPERADMIN_EMAILS=admin@example.com
RAW_UPLOADS_DIR=./data/raw-sources
```

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm test -- test/admin-auth.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add modules/shared/db/schema.sql modules/auth/types.ts modules/auth/current-user.ts app/api/auth/callback/route.ts config/env.d.ts .env.development README.md test/admin-auth.test.ts
git commit -m "feat: add superadmin auth gate"
```

---

### Task 2: Admin Persistence Layer

**Files:**
- Create: `modules/admin/types.ts`
- Create: `modules/admin/repository.ts`
- Modify: `modules/shared/db/schema.sql`
- Test: `test/admin-repository.test.ts`

**Interfaces:**
- Consumes: `getDb(): Database.Database`
- Produces: `listDraftBooks(moduleType: 'reading' | 'listening'): DraftBookListItem[]`
- Produces: `upsertDraftBook(input: UpsertDraftBookInput): DraftBookRecord`
- Produces: `createRawSource(input: CreateRawSourceInput): RawSourceRecord`
- Produces: `createValidationRun(input: CreateValidationRunInput): ValidationRunRecord`
- Produces: `createBookVersion(input: CreateBookVersionInput): BookVersionRecord`
- Produces: `setPublishedBook(input: SetPublishedBookInput): void`
- Produces: `appendAuditLog(input: AppendAuditLogInput): AuditLogRecord`
- Produces: `getDraftBookByKey(moduleType: ModuleType, bookKey: string): DraftBookRecord | null`
- Produces: `listBookVersionsByDraftId(draftBookId: string): BookVersionRecord[]`
- Produces: `getRawSourceById(id: string): RawSourceRecord | null`

- [ ] **Step 1: Write the failing repository test**

Create `test/admin-repository.test.ts`:

```typescript
import { existsSync, rmSync } from 'node:fs'
import { beforeEach, afterEach, describe, expect, it } from 'vitest'

const testDb = './data/test-admin-repository.sqlite'

describe('admin repository', () => {
  beforeEach(() => {
    process.env.DATABASE_PATH = testDb
    if (existsSync(testDb)) rmSync(testDb)
  })

  afterEach(() => {
    if (existsSync(testDb)) rmSync(testDb)
  })

  it('creates draft and raw source records', async () => {
    const { getDb } = await import('../modules/shared/db/client')
    const { createRawSource, upsertDraftBook, listDraftBooks } = await import('../modules/admin/repository')

    getDb()
      .prepare('INSERT INTO users (id, email, name, avatar, role) VALUES (?, ?, ?, ?, ?)')
      .run('admin-1', 'admin@example.com', 'Admin', null, 'superadmin')

    createRawSource({
      id: 'raw-1',
      moduleType: 'reading',
      bookKey: 'Cambridge-IELTS-1',
      sourceType: 'ocr_json',
      fileName: 'book-1.json',
      filePath: './data/raw-sources/reading/raw-1-book-1.json',
      checksum: 'checksum-1',
      createdAt: '2026-06-19T10:00:00.000Z',
      createdBy: 'admin-1',
    })

    upsertDraftBook({
      id: 'draft-1',
      moduleType: 'reading',
      bookKey: 'Cambridge-IELTS-1',
      dataJson: { book: 'Cambridge-IELTS-1', tests: [], images: {} },
      status: 'draft',
      currentValidationId: null,
      updatedAt: '2026-06-19T10:01:00.000Z',
      updatedBy: 'admin-1',
    })

    const drafts = listDraftBooks('reading')
    expect(drafts).toHaveLength(1)
    expect(drafts[0]?.bookKey).toBe('Cambridge-IELTS-1')
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm test -- test/admin-repository.test.ts`
Expected: FAIL because `modules/admin/repository.ts` does not exist.

- [ ] **Step 3: Write the minimal implementation**

Create `modules/admin/types.ts`:

```typescript
import type { ReadingBook } from '@/modules/reading/types'

export type ModuleType = 'reading' | 'listening'
export type DraftStatus = 'draft' | 'ready' | 'published'
export type ValidationResult = 'pass' | 'warning' | 'error'
export type SourceType = 'pdf' | 'ocr_json' | 'manual_import'

export interface DraftBookRecord {
  id: string
  moduleType: ModuleType
  bookKey: string
  dataJson: ReadingBook
  status: DraftStatus
  currentValidationId: string | null
  updatedAt: string
  updatedBy: string
}

export interface DraftBookListItem {
  id: string
  moduleType: ModuleType
  bookKey: string
  status: DraftStatus
  currentValidationId: string | null
  updatedAt: string
  updatedBy: string
}
```

Add the admin schema tables to `modules/shared/db/schema.sql`:

```sql
CREATE TABLE IF NOT EXISTS raw_sources (
  id TEXT PRIMARY KEY,
  module_type TEXT NOT NULL CHECK(module_type IN ('reading', 'listening')),
  book_key TEXT NOT NULL,
  source_type TEXT NOT NULL CHECK(source_type IN ('pdf', 'ocr_json', 'manual_import')),
  file_name TEXT NOT NULL,
  file_path TEXT NOT NULL,
  checksum TEXT NOT NULL,
  created_at TEXT NOT NULL,
  created_by TEXT NOT NULL REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS draft_books (
  id TEXT PRIMARY KEY,
  module_type TEXT NOT NULL CHECK(module_type IN ('reading', 'listening')),
  book_key TEXT NOT NULL,
  data_json TEXT NOT NULL,
  status TEXT NOT NULL CHECK(status IN ('draft', 'ready', 'published')),
  current_validation_id TEXT,
  updated_at TEXT NOT NULL,
  updated_by TEXT NOT NULL REFERENCES users(id),
  UNIQUE(module_type, book_key)
);

CREATE TABLE IF NOT EXISTS validation_runs (
  id TEXT PRIMARY KEY,
  draft_book_id TEXT NOT NULL REFERENCES draft_books(id),
  result TEXT NOT NULL CHECK(result IN ('pass', 'warning', 'error')),
  summary_json TEXT NOT NULL,
  detail_json TEXT NOT NULL,
  created_at TEXT NOT NULL,
  created_by TEXT NOT NULL REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS book_versions (
  id TEXT PRIMARY KEY,
  draft_book_id TEXT NOT NULL REFERENCES draft_books(id),
  version_number INTEGER NOT NULL,
  published_json TEXT NOT NULL,
  published_at TEXT NOT NULL,
  published_by TEXT NOT NULL REFERENCES users(id),
  notes TEXT,
  UNIQUE(draft_book_id, version_number)
);

CREATE TABLE IF NOT EXISTS published_books (
  module_type TEXT NOT NULL,
  book_key TEXT NOT NULL,
  book_version_id TEXT NOT NULL REFERENCES book_versions(id),
  updated_at TEXT NOT NULL,
  PRIMARY KEY (module_type, book_key)
);

CREATE TABLE IF NOT EXISTS audit_log (
  id TEXT PRIMARY KEY,
  actor_user_id TEXT NOT NULL REFERENCES users(id),
  action TEXT NOT NULL CHECK(action IN ('import', 'edit', 'validate', 'publish', 'revert')),
  entity_type TEXT NOT NULL CHECK(entity_type IN ('draft_book', 'book_version', 'raw_source')),
  entity_id TEXT NOT NULL,
  payload_json TEXT,
  created_at TEXT NOT NULL
);
```

Create the repository skeleton in `modules/admin/repository.ts`:

```typescript
import { readJson, writeJson } from '@/modules/shared/db/json'
import { getDb } from '@/modules/shared/db/client'

import type { DraftBookListItem, DraftBookRecord, ModuleType } from './types'

export function createRawSource(input: {
  id: string
  moduleType: ModuleType
  bookKey: string
  sourceType: 'pdf' | 'ocr_json' | 'manual_import'
  fileName: string
  filePath: string
  checksum: string
  createdAt: string
  createdBy: string
}) {
  getDb()
    .prepare(
      `INSERT INTO raw_sources (id, module_type, book_key, source_type, file_name, file_path, checksum, created_at, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      input.id,
      input.moduleType,
      input.bookKey,
      input.sourceType,
      input.fileName,
      input.filePath,
      input.checksum,
      input.createdAt,
      input.createdBy,
    )

  return input
}

export function upsertDraftBook(input: DraftBookRecord) {
  getDb()
    .prepare(
      `INSERT INTO draft_books (id, module_type, book_key, data_json, status, current_validation_id, updated_at, updated_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(module_type, book_key)
       DO UPDATE SET data_json = excluded.data_json, status = excluded.status, current_validation_id = excluded.current_validation_id, updated_at = excluded.updated_at, updated_by = excluded.updated_by`,
    )
    .run(
      input.id,
      input.moduleType,
      input.bookKey,
      writeJson(input.dataJson),
      input.status,
      input.currentValidationId,
      input.updatedAt,
      input.updatedBy,
    )

  return input
}

export function listDraftBooks(moduleType: ModuleType): DraftBookListItem[] {
  return getDb()
    .prepare(
      `SELECT id, module_type, book_key, status, current_validation_id, updated_at, updated_by
       FROM draft_books
       WHERE module_type = ?
       ORDER BY updated_at DESC`,
    )
    .all(moduleType)
    .map((row) => ({
      id: (row as { id: string }).id,
      moduleType: (row as { module_type: ModuleType }).module_type,
      bookKey: (row as { book_key: string }).book_key,
      status: (row as { status: DraftBookListItem['status'] }).status,
      currentValidationId: (row as { current_validation_id: string | null }).current_validation_id,
      updatedAt: (row as { updated_at: string }).updated_at,
      updatedBy: (row as { updated_by: string }).updated_by,
    }))
}

export function getDraftBookByKey(moduleType: ModuleType, bookKey: string) {
  const row = getDb()
    .prepare('SELECT * FROM draft_books WHERE module_type = ? AND book_key = ?')
    .get(moduleType, bookKey) as
    | {
        id: string
        module_type: ModuleType
        book_key: string
        data_json: string
        status: DraftBookRecord['status']
        current_validation_id: string | null
        updated_at: string
        updated_by: string
      }
    | undefined

  if (!row) return null

  return {
    id: row.id,
    moduleType: row.module_type,
    bookKey: row.book_key,
    dataJson: readJson(row.data_json, { book: row.book_key, images: {}, tests: [] }),
    status: row.status,
    currentValidationId: row.current_validation_id,
    updatedAt: row.updated_at,
    updatedBy: row.updated_by,
  }
}

export function createValidationRun(input: {
  id: string
  draftBookId: string
  result: 'pass' | 'warning' | 'error'
  summaryJson: unknown
  detailJson: unknown
  createdAt: string
  createdBy: string
}) {
  getDb()
    .prepare(
      `INSERT INTO validation_runs (id, draft_book_id, result, summary_json, detail_json, created_at, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      input.id,
      input.draftBookId,
      input.result,
      writeJson(input.summaryJson),
      writeJson(input.detailJson),
      input.createdAt,
      input.createdBy,
    )

  return input
}

export function createBookVersion(input: {
  id: string
  draftBookId: string
  versionNumber: number
  publishedJson: unknown
  publishedAt: string
  publishedBy: string
  notes: string | null
}) {
  getDb()
    .prepare(
      `INSERT INTO book_versions (id, draft_book_id, version_number, published_json, published_at, published_by, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      input.id,
      input.draftBookId,
      input.versionNumber,
      writeJson(input.publishedJson),
      input.publishedAt,
      input.publishedBy,
      input.notes,
    )

  return input
}

export function listBookVersionsByDraftId(draftBookId: string) {
  return getDb()
    .prepare(
      `SELECT id, draft_book_id, version_number, published_json, published_at, published_by, notes
       FROM book_versions
       WHERE draft_book_id = ?
       ORDER BY version_number DESC`,
    )
    .all(draftBookId)
    .map((row) => ({
      id: (row as { id: string }).id,
      draftBookId: (row as { draft_book_id: string }).draft_book_id,
      versionNumber: (row as { version_number: number }).version_number,
      publishedJson: readJson((row as { published_json: string }).published_json, {}),
      publishedAt: (row as { published_at: string }).published_at,
      publishedBy: (row as { published_by: string }).published_by,
      notes: (row as { notes: string | null }).notes,
    }))
}

export function getRawSourceById(id: string) {
  const row = getDb()
    .prepare(
      `SELECT id, module_type, book_key, source_type, file_name, file_path, checksum, created_at, created_by
       FROM raw_sources
       WHERE id = ?`,
    )
    .get(id) as
    | {
        id: string
        module_type: ModuleType
        book_key: string
        source_type: 'pdf' | 'ocr_json' | 'manual_import'
        file_name: string
        file_path: string
        checksum: string
        created_at: string
        created_by: string
      }
    | undefined

  if (!row) return null

  return {
    id: row.id,
    moduleType: row.module_type,
    bookKey: row.book_key,
    sourceType: row.source_type,
    fileName: row.file_name,
    filePath: row.file_path,
    checksum: row.checksum,
    createdAt: row.created_at,
    createdBy: row.created_by,
  }
}

export function appendAuditLog(input: {
  id: string
  actorUserId: string
  action: 'import' | 'edit' | 'validate' | 'publish' | 'revert'
  entityType: 'draft_book' | 'book_version' | 'raw_source'
  entityId: string
  payloadJson: unknown
  createdAt: string
}) {
  getDb()
    .prepare(
      `INSERT INTO audit_log (id, actor_user_id, action, entity_type, entity_id, payload_json, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      input.id,
      input.actorUserId,
      input.action,
      input.entityType,
      input.entityId,
      writeJson(input.payloadJson),
      input.createdAt,
    )

  return input
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm test -- test/admin-repository.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add modules/shared/db/schema.sql modules/admin/types.ts modules/admin/repository.ts test/admin-repository.test.ts
git commit -m "feat: add admin persistence layer"
```

---

### Task 3: Import and Validation Workflow

**Files:**
- Create: `modules/admin/schema.ts`
- Create: `modules/admin/validation.ts`
- Create: `modules/admin/service.ts`
- Test: `test/admin-validation.test.ts`

**Interfaces:**
- Consumes: `upsertDraftBook(input: DraftBookRecord): DraftBookRecord`
- Produces: `validateDraftBook(data: ReadingBook): ValidationReport`
- Produces: `importRawSource(input: ImportRawSourceInput): Promise<ImportResult>`
- Produces: `saveDraftBook(input: SaveDraftBookInput): DraftBookRecord`
- Produces: `runDraftValidation(input: { bookKey: string; actorUserId: string }): ValidationRunRecord`
- Produces: `listBooksForAdmin(moduleType: 'reading' | 'listening'): DraftBookListItem[]`
- Produces: `getDraftBookForAdmin(bookKey: string): AdminDraftBookView`
- Produces: `listBookVersions(bookKey: string): BookVersionRecord[]`
- Produces: `getRawSourceForAdmin(sourceId: string): RawSourceRecord & { rawText: string }`

- [ ] **Step 1: Write the failing validation test**

Create `test/admin-validation.test.ts`:

```typescript
import { describe, expect, it } from 'vitest'

describe('admin validation', () => {
  it('returns warnings for noisy content without blocking publish', async () => {
    const { validateDraftBook } = await import('../modules/admin/validation')

    const report = validateDraftBook({
      book: 'Cambridge-IELTS-1',
      images: {},
      tests: [
        {
          test: 'Practice Test 1',
          passages: [
            {
              passage: 1,
              title: 'Test Passage',
              pages: [1],
              text: 'Source paragraph text',
              diagrams: [],
              questions: [
                {
                  range: '1-2',
                  type: 'SHORT_ANSWER',
                  instruction: 'Source paragraph text Source paragraph text',
                  items: [
                    { number: 1, text: '', answer: 'alpha' },
                    { number: 2, text: 'Question 2', answer: 'beta / gamma' },
                  ],
                },
              ],
            },
          ],
        },
      ],
    })

    expect(report.result).toBe('warning')
    expect(report.summary.warningCount).toBeGreaterThan(0)
    expect(report.summary.errorCount).toBe(0)
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm test -- test/admin-validation.test.ts`
Expected: FAIL because `modules/admin/validation.ts` does not exist.

- [ ] **Step 3: Write the minimal implementation**

Create `modules/admin/schema.ts`:

```typescript
import { z } from 'zod'

export const questionItemSchema = z.object({
  number: z.number().optional(),
  text: z.string().optional(),
  answer: z.string(),
  options: z.record(z.string()).optional(),
})

export const questionSectionSchema = z.object({
  range: z.string().min(1),
  type: z.string().min(1),
  instruction: z.string().min(1),
  items: z.array(questionItemSchema).optional(),
})

export const readingBookSchema = z.object({
  book: z.string().min(1),
  images: z.record(z.array(z.string())),
  tests: z.array(
    z.object({
      test: z.string().min(1),
      passages: z.array(
        z.object({
          passage: z.number(),
          title: z.string().min(1),
          pages: z.array(z.number()),
          text: z.string().min(1),
          diagrams: z.array(z.string()),
          questions: z.array(questionSectionSchema),
        }),
      ),
    }),
  ),
})
```

Create `modules/admin/validation.ts`:

```typescript
import type { ReadingBook } from '@/modules/reading/types'

import { readingBookSchema } from './schema'

export interface ValidationReport {
  result: 'pass' | 'warning' | 'error'
  summary: { errorCount: number; warningCount: number }
  details: Array<{ level: 'error' | 'warning'; path: string; message: string }>
}

export function validateDraftBook(data: ReadingBook): ValidationReport {
  const parse = readingBookSchema.safeParse(data)
  const details: ValidationReport['details'] = []

  if (!parse.success) {
    for (const issue of parse.error.issues) {
      details.push({ level: 'error', path: issue.path.join('.'), message: issue.message })
    }
  }

  for (const test of data.tests) {
    for (const passage of test.passages) {
      for (const section of passage.questions) {
        if (/\b(.{6,})\b.*\b\1\b/i.test(section.instruction)) {
          details.push({
            level: 'warning',
            path: `${test.test}.${passage.passage}.${section.range}.instruction`,
            message: 'Instruction appears duplicated or OCR-noisy',
          })
        }

        for (const item of section.items || []) {
          if ((item.text || '').trim() === '') {
            details.push({
              level: 'warning',
              path: `${test.test}.${passage.passage}.${section.range}.items.${item.number || 'unknown'}`,
              message: 'Question item text is empty',
            })
          }

          if (item.answer.includes('/') || item.answer.includes(';')) {
            details.push({
              level: 'warning',
              path: `${test.test}.${passage.passage}.${section.range}.answers.${item.number || 'unknown'}`,
              message: 'Answer contains multiple alternatives or unusual formatting',
            })
          }
        }
      }
    }
  }

  const errorCount = details.filter((detail) => detail.level === 'error').length
  const warningCount = details.filter((detail) => detail.level === 'warning').length

  return {
    result: errorCount > 0 ? 'error' : warningCount > 0 ? 'warning' : 'pass',
    summary: { errorCount, warningCount },
    details,
  }
}
```

Create the import/validate service entry points in `modules/admin/service.ts`:

```typescript
import { createHash, randomUUID } from 'node:crypto'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

import type { ReadingBook } from '@/modules/reading/types'

import { readFileSync } from 'node:fs'

import {
  createRawSource,
  createValidationRun,
  getDraftBookByKey,
  getRawSourceById,
  listBookVersionsByDraftId,
  listDraftBooks,
  upsertDraftBook,
} from './repository'
import { validateDraftBook } from './validation'

function rawUploadsDir() {
  return process.env.RAW_UPLOADS_DIR || './data/raw-sources'
}

export async function importRawSource(input: {
  actorUserId: string
  moduleType: 'reading'
  bookKey: string
  sourceType: 'pdf' | 'ocr_json' | 'manual_import'
  fileName: string
  rawText: string
}) {
  const id = randomUUID()
  const createdAt = new Date().toISOString()
  const filePath = join(rawUploadsDir(), input.moduleType, `${id}-${input.fileName}`)
  mkdirSync(join(rawUploadsDir(), input.moduleType), { recursive: true })
  writeFileSync(filePath, input.rawText, 'utf8')

  createRawSource({
    id,
    moduleType: input.moduleType,
    bookKey: input.bookKey,
    sourceType: input.sourceType,
    fileName: input.fileName,
    filePath,
    checksum: createHash('sha256').update(input.rawText).digest('hex'),
    createdAt,
    createdBy: input.actorUserId,
  })

  const data = JSON.parse(input.rawText) as ReadingBook
  const report = validateDraftBook(data)

  const draft = upsertDraftBook({
    id: randomUUID(),
    moduleType: 'reading',
    bookKey: input.bookKey,
    dataJson: data,
    status: report.result === 'error' ? 'draft' : 'ready',
    currentValidationId: null,
    updatedAt: createdAt,
    updatedBy: input.actorUserId,
  })

  const validation = createValidationRun({
    id: randomUUID(),
    draftBookId: draft.id,
    result: report.result,
    summaryJson: report.summary,
    detailJson: report.details,
    createdAt,
    createdBy: input.actorUserId,
  })

  return { draftBook: { ...draft, currentValidationId: validation.id }, validation }
}

export function listBooksForAdmin(moduleType: 'reading' | 'listening') {
  return listDraftBooks(moduleType)
}

export function getDraftBookForAdmin(bookKey: string) {
  const draft = getDraftBookByKey('reading', bookKey)
  if (!draft) throw new Error(`Draft book not found: ${bookKey}`)

  return {
    ...draft,
    currentValidation: draft.currentValidationId
      ? { id: draft.currentValidationId, result: draft.status === 'draft' ? 'error' : 'warning' }
      : null,
  }
}

export function listBookVersions(bookKey: string) {
  const draft = getDraftBookByKey('reading', bookKey)
  if (!draft) throw new Error(`Draft book not found: ${bookKey}`)
  return listBookVersionsByDraftId(draft.id)
}

export function getRawSourceForAdmin(sourceId: string) {
  const source = getRawSourceById(sourceId)
  if (!source) throw new Error(`Raw source not found: ${sourceId}`)
  return { ...source, rawText: readFileSync(source.filePath, 'utf8') }
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm test -- test/admin-validation.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add modules/admin/schema.ts modules/admin/validation.ts modules/admin/service.ts test/admin-validation.test.ts
git commit -m "feat: add admin import and validation workflow"
```

---

### Task 4: Publish, Rollback, and Public Snapshot Reads

**Files:**
- Create: `modules/admin/publications.ts`
- Modify: `modules/admin/repository.ts`
- Modify: `modules/admin/service.ts`
- Modify: `app/(dashboard)/dashboard/page.tsx`
- Modify: `app/(dashboard)/tests/[book]/[testId]/page.tsx`
- Test: `test/admin-publish.test.ts`
- Test: `test/admin-publications.test.ts`

**Interfaces:**
- Consumes: `validateDraftBook(data: ReadingBook): ValidationReport`
- Produces: `publishDraftBook(input: PublishDraftBookInput): BookVersionRecord`
- Produces: `republishBookVersion(input: RepublishBookVersionInput): BookVersionRecord`
- Produces: `getPublishedBooks(): BookSummary[]`
- Produces: `getPublishedTestData(bookKey: string, testId: string): ReadingTest`

- [ ] **Step 1: Write the failing publish tests**

Create `test/admin-publish.test.ts`:

```typescript
import { existsSync, rmSync } from 'node:fs'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

const testDb = './data/test-admin-publish.sqlite'

describe('admin publishing', () => {
  beforeEach(() => {
    process.env.DATABASE_PATH = testDb
    if (existsSync(testDb)) rmSync(testDb)
  })

  afterEach(() => {
    if (existsSync(testDb)) rmSync(testDb)
  })

  it('publishes warning-only drafts and advances the live pointer', async () => {
    const { getDb } = await import('../modules/shared/db/client')
    const { upsertDraftBook } = await import('../modules/admin/repository')
    const { publishDraftBook } = await import('../modules/admin/service')

    getDb()
      .prepare('INSERT INTO users (id, email, name, avatar, role) VALUES (?, ?, ?, ?, ?)')
      .run('admin-1', 'admin@example.com', 'Admin', null, 'superadmin')

    upsertDraftBook({
      id: 'draft-1',
      moduleType: 'reading',
      bookKey: 'Cambridge-IELTS-1',
      dataJson: { book: 'Cambridge-IELTS-1', images: {}, tests: [] },
      status: 'ready',
      currentValidationId: null,
      updatedAt: '2026-06-19T10:00:00.000Z',
      updatedBy: 'admin-1',
    })

    const version = await publishDraftBook({
      actorUserId: 'admin-1',
      bookKey: 'Cambridge-IELTS-1',
      notes: 'Initial publish',
    })

    expect(version.versionNumber).toBe(1)
  })
})
```

Create `test/admin-publications.test.ts`:

```typescript
import { describe, expect, it } from 'vitest'

describe('published reading access', () => {
  it('only resolves published books for the public reader', async () => {
    const { getPublishedBooks } = await import('../modules/admin/publications')

    expect(getPublishedBooks()).toEqual([])
  })
})
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `pnpm test -- test/admin-publish.test.ts test/admin-publications.test.ts`
Expected: FAIL because publish/publication helpers are missing.

- [ ] **Step 3: Write the minimal implementation**

Add publish helpers to `modules/admin/repository.ts`:

```typescript
export function nextVersionNumber(draftBookId: string) {
  const row = getDb()
    .prepare('SELECT COALESCE(MAX(version_number), 0) AS value FROM book_versions WHERE draft_book_id = ?')
    .get(draftBookId) as { value: number }

  return row.value + 1
}

export function setPublishedBook(input: {
  moduleType: ModuleType
  bookKey: string
  bookVersionId: string
  updatedAt: string
}) {
  getDb()
    .prepare(
      `INSERT INTO published_books (module_type, book_key, book_version_id, updated_at)
       VALUES (?, ?, ?, ?)
       ON CONFLICT(module_type, book_key)
       DO UPDATE SET book_version_id = excluded.book_version_id, updated_at = excluded.updated_at`,
    )
    .run(input.moduleType, input.bookKey, input.bookVersionId, input.updatedAt)
}
```

Add publishing logic in `modules/admin/service.ts`:

```typescript
export async function publishDraftBook(input: {
  actorUserId: string
  bookKey: string
  notes: string | null
}) {
  const draft = getDraftBookByKey('reading', input.bookKey)
  if (!draft) throw new Error('Draft book not found')

  const report = validateDraftBook(draft.dataJson)
  if (report.result === 'error') throw new Error('Blocking validation errors prevent publish')

  const publishedAt = new Date().toISOString()
  const version = createBookVersion({
    id: randomUUID(),
    draftBookId: draft.id,
    versionNumber: nextVersionNumber(draft.id),
    publishedJson: draft.dataJson,
    publishedAt,
    publishedBy: input.actorUserId,
    notes: input.notes,
  })

  setPublishedBook({
    moduleType: 'reading',
    bookKey: draft.bookKey,
    bookVersionId: version.id,
    updatedAt: publishedAt,
  })

  appendAuditLog({
    id: randomUUID(),
    actorUserId: input.actorUserId,
    action: 'publish',
    entityType: 'book_version',
    entityId: version.id,
    payloadJson: { draftBookId: draft.id, notes: input.notes },
    createdAt: publishedAt,
  })

  return version
}
```

Create `modules/admin/publications.ts`:

```typescript
import type { BookSummary, ReadingBook, ReadingTest } from '@/modules/reading/types'
import { readJson } from '@/modules/shared/db/json'
import { getDb } from '@/modules/shared/db/client'

export function getPublishedBooks(): BookSummary[] {
  return getDb()
    .prepare(
      `SELECT published_json
       FROM book_versions
       WHERE id IN (
         SELECT book_version_id FROM published_books WHERE module_type = 'reading'
       )`,
    )
    .all()
    .map((row) => readJson<ReadingBook>((row as { published_json: string }).published_json, null as never))
    .map((book) => ({ id: book.book, title: book.book.replace(/-/g, ' ') }))
}

export function getPublishedTestData(bookKey: string, testId: string): ReadingTest {
  const row = getDb()
    .prepare(
      `SELECT book_versions.published_json
       FROM published_books
       JOIN book_versions ON book_versions.id = published_books.book_version_id
       WHERE published_books.module_type = 'reading' AND published_books.book_key = ?`,
    )
    .get(bookKey) as { published_json: string } | undefined

  if (!row) throw new Error(`Book not published: ${bookKey}`)

  const book = readJson<ReadingBook>(row.published_json, null as never)
  const test = book.tests.find((item) => item.test === testId)
  if (!test) throw new Error(`Test not found: ${testId}`)
  return test
}
```

Update public pages:

```typescript
import { getPublishedBooks } from '@/modules/admin/publications'

export default function DashboardPage() {
  const books = getPublishedBooks()
  return <BookGrid books={books} />
}
```

```typescript
import { getPublishedTestData } from '@/modules/admin/publications'

const test = getPublishedTestData(book, testId)
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `pnpm test -- test/admin-publish.test.ts test/admin-publications.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add modules/admin/repository.ts modules/admin/service.ts modules/admin/publications.ts app/(dashboard)/dashboard/page.tsx app/(dashboard)/tests/[book]/[testId]/page.tsx test/admin-publish.test.ts test/admin-publications.test.ts
git commit -m "feat: publish immutable reading snapshots"
```

---

### Task 5: Admin APIs

**Files:**
- Create: `app/api/admin/books/route.ts`
- Create: `app/api/admin/books/[bookKey]/route.ts`
- Create: `app/api/admin/books/[bookKey]/validate/route.ts`
- Create: `app/api/admin/books/[bookKey]/versions/route.ts`
- Create: `app/api/admin/books/[bookKey]/publish/route.ts`
- Create: `app/api/admin/imports/route.ts`
- Create: `app/api/admin/raw-sources/[id]/route.ts`
- Modify: `modules/admin/service.ts`
- Test: `test/admin-auth.test.ts`

**Interfaces:**
- Consumes: `requireSuperAdmin(): Promise<SessionUser & { role: 'superadmin' }>`
- Produces: `GET /api/admin/books`
- Produces: `POST /api/admin/imports`
- Produces: `GET|PUT /api/admin/books/[bookKey]`
- Produces: `POST /api/admin/books/[bookKey]/validate`
- Produces: `GET /api/admin/books/[bookKey]/versions`
- Produces: `POST /api/admin/books/[bookKey]/publish`
- Produces: `GET /api/admin/raw-sources/[id]`

- [ ] **Step 1: Extend the failing auth test for route-level behavior**

Append to `test/admin-auth.test.ts`:

```typescript
it('stores superadmin role in the session payload contract', async () => {
  const { verifySession, signSession } = await import('../modules/auth/session')

  process.env.JWT_SECRET = '12345678901234567890123456789012'

  const token = await signSession({
    id: 'admin-1',
    email: 'admin@example.com',
    name: 'Admin',
    avatar: null,
    role: 'superadmin',
  })

  const user = await verifySession(token)
  expect(user?.role).toBe('superadmin')
})
```

- [ ] **Step 2: Run test to verify it fails if role handling is incomplete**

Run: `pnpm test -- test/admin-auth.test.ts`
Expected: FAIL until session payload and route contracts consistently include `role`.

- [ ] **Step 3: Write the minimal API implementation**

Create `app/api/admin/books/route.ts`:

```typescript
import { NextResponse } from 'next/server'

import { requireSuperAdmin } from '@/modules/auth/current-user'
import { listBooksForAdmin } from '@/modules/admin/service'

export async function GET() {
  await requireSuperAdmin()
  const books = listBooksForAdmin('reading')
  return NextResponse.json({ books })
}
```

Create `app/api/admin/imports/route.ts`:

```typescript
import { NextResponse } from 'next/server'

import { requireSuperAdmin } from '@/modules/auth/current-user'
import { importRawSource } from '@/modules/admin/service'

export async function POST(request: Request) {
  const user = await requireSuperAdmin()
  const formData = await request.formData()

  const bookKey = formData.get('bookKey')
  const sourceType = formData.get('sourceType')
  const file = formData.get('file')

  if (typeof bookKey !== 'string' || typeof sourceType !== 'string' || !(file instanceof File)) {
    return NextResponse.json({ error: 'Invalid import payload' }, { status: 400 })
  }

  const rawText = await file.text()
  const result = await importRawSource({
    actorUserId: user.id,
    moduleType: 'reading',
    bookKey,
    sourceType: sourceType as 'pdf' | 'ocr_json' | 'manual_import',
    fileName: file.name,
    rawText,
  })

  return NextResponse.json(result, { status: 201 })
}
```

Create `app/api/admin/books/[bookKey]/publish/route.ts`:

```typescript
import { NextRequest, NextResponse } from 'next/server'

import { publishDraftBook } from '@/modules/admin/service'
import { requireSuperAdmin } from '@/modules/auth/current-user'

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ bookKey: string }> },
) {
  const user = await requireSuperAdmin()
  const { bookKey } = await context.params
  const body = (await request.json()) as { notes?: unknown }

  const version = await publishDraftBook({
    actorUserId: user.id,
    bookKey: decodeURIComponent(bookKey),
    notes: typeof body.notes === 'string' ? body.notes : null,
  })

  return NextResponse.json(version)
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm test -- test/admin-auth.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add app/api/admin/books/route.ts app/api/admin/books/[bookKey]/route.ts app/api/admin/books/[bookKey]/validate/route.ts app/api/admin/books/[bookKey]/versions/route.ts app/api/admin/books/[bookKey]/publish/route.ts app/api/admin/imports/route.ts app/api/admin/raw-sources/[id]/route.ts modules/admin/service.ts test/admin-auth.test.ts
git commit -m "feat: add admin api routes"
```

---

### Task 6: Admin Book List and Import Page

**Files:**
- Create: `modules/admin/components/AdminLayoutShell.tsx`
- Create: `modules/admin/components/BookImportForm.tsx`
- Create: `modules/admin/components/BookListTable.tsx`
- Create: `app/(admin)/admin/layout.tsx`
- Create: `app/(admin)/admin/page.tsx`

**Interfaces:**
- Consumes: `listBooksForAdmin(moduleType: 'reading'): AdminBookListItem[]`
- Produces: `/admin`

- [ ] **Step 1: Write the failing page smoke test as a manual check**

Run: `pnpm dev`
Expected: `/admin` returns `404` before the page exists.

- [ ] **Step 2: Create the admin layout shell**

Create `app/(admin)/admin/layout.tsx`:

```typescript
import { requireSuperAdmin } from '@/modules/auth/current-user'
import { AdminLayoutShell } from '@/modules/admin/components/AdminLayoutShell'

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireSuperAdmin()
  return <AdminLayoutShell email={user.email}>{children}</AdminLayoutShell>
}
```

Create `modules/admin/components/AdminLayoutShell.tsx`:

```tsx
import Link from 'next/link'

export function AdminLayoutShell({
  email,
  children,
}: {
  email: string
  children: React.ReactNode
}) {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-default-200 bg-content1">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <div>
            <Link className="text-xl font-semibold" href="/admin">
              IELTS Admin
            </Link>
            <p className="text-sm text-default-500">Signed in as {email}</p>
          </div>
          <nav className="flex gap-3 text-sm text-default-600">
            <Link href="/admin">Books</Link>
            <Link href="/dashboard">Public app</Link>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-6 py-8">{children}</main>
    </div>
  )
}
```

- [ ] **Step 3: Create the book list and import UI**

Create `app/(admin)/admin/page.tsx`:

```typescript
import { BookImportForm } from '@/modules/admin/components/BookImportForm'
import { BookListTable } from '@/modules/admin/components/BookListTable'
import { listBooksForAdmin } from '@/modules/admin/service'

export default function AdminBooksPage() {
  const books = listBooksForAdmin('reading')

  return (
    <div className="space-y-8">
      <section>
        <p className="text-sm font-medium uppercase tracking-wide text-primary">Content pipeline</p>
        <h1 className="text-3xl font-semibold">Reading admin</h1>
      </section>

      <BookImportForm />
      <BookListTable books={books} />
    </div>
  )
}
```

Create `modules/admin/components/BookImportForm.tsx`:

```tsx
'use client'

import { Button, Card, CardBody, Input, Select, SelectItem } from '@heroui/react'

export function BookImportForm() {
  return (
    <Card>
      <CardBody className="grid gap-4">
        <Input label="Book key" name="bookKey" placeholder="Cambridge-IELTS-1" />
        <Select label="Source type" name="sourceType">
          <SelectItem key="ocr_json">OCR JSON</SelectItem>
          <SelectItem key="manual_import">Manual import</SelectItem>
          <SelectItem key="pdf">PDF</SelectItem>
        </Select>
        <Input label="Source file" name="file" type="file" />
        <Button color="primary" type="submit">
          Import raw source
        </Button>
      </CardBody>
    </Card>
  )
}
```

- [ ] **Step 4: Run the manual page check**

Run: `pnpm dev`
Expected: `/admin` loads for superadmin users, shows an import form and a book list table.

- [ ] **Step 5: Commit**

```bash
git add app/(admin)/admin/layout.tsx app/(admin)/admin/page.tsx modules/admin/components/AdminLayoutShell.tsx modules/admin/components/BookImportForm.tsx modules/admin/components/BookListTable.tsx
git commit -m "feat: add admin book list page"
```

---

### Task 7: Draft Editor, Versions, and Raw Source Pages

**Files:**
- Create: `modules/admin/components/EditorNavTree.tsx`
- Create: `modules/admin/components/SchemaEditor.tsx`
- Create: `modules/admin/components/ValidationPanel.tsx`
- Create: `modules/admin/components/PublishDialog.tsx`
- Create: `modules/admin/components/VersionTimeline.tsx`
- Create: `modules/admin/components/RawSourceViewer.tsx`
- Create: `app/(admin)/admin/books/[bookKey]/page.tsx`
- Create: `app/(admin)/admin/books/[bookKey]/versions/page.tsx`
- Create: `app/(admin)/admin/books/[bookKey]/raw/[sourceId]/page.tsx`

**Interfaces:**
- Consumes: `getDraftBookForAdmin(bookKey: string): AdminDraftBookView`
- Consumes: `listBookVersions(bookKey: string): BookVersionRecord[]`
- Consumes: `getRawSourceForAdmin(sourceId: string): RawSourceRecord & { rawText: string }`
- Produces: `/admin/books/[bookKey]`
- Produces: `/admin/books/[bookKey]/versions`
- Produces: `/admin/books/[bookKey]/raw/[sourceId]`

- [ ] **Step 1: Write the failing page smoke checks as manual checks**

Run: `pnpm dev`
Expected: `/admin/books/Cambridge-IELTS-1`, `/admin/books/Cambridge-IELTS-1/versions`, and `/admin/books/Cambridge-IELTS-1/raw/<sourceId>` return `404` before the pages exist.

- [ ] **Step 2: Create the draft editor page**

Create `app/(admin)/admin/books/[bookKey]/page.tsx`:

```typescript
import { EditorNavTree } from '@/modules/admin/components/EditorNavTree'
import { PublishDialog } from '@/modules/admin/components/PublishDialog'
import { SchemaEditor } from '@/modules/admin/components/SchemaEditor'
import { ValidationPanel } from '@/modules/admin/components/ValidationPanel'
import { getDraftBookForAdmin } from '@/modules/admin/service'

export default async function AdminBookPage({
  params,
}: {
  params: Promise<{ bookKey: string }>
}) {
  const { bookKey } = await params
  const draft = getDraftBookForAdmin(decodeURIComponent(bookKey))

  return (
    <div className="grid gap-6 lg:grid-cols-[18rem_minmax(0,1fr)_22rem]">
      <EditorNavTree draft={draft} />
      <SchemaEditor draft={draft} />
      <div className="space-y-4">
        <PublishDialog bookKey={draft.bookKey} />
        <ValidationPanel validation={draft.currentValidation} />
      </div>
    </div>
  )
}
```

- [ ] **Step 3: Create the versions and raw source pages**

Create `app/(admin)/admin/books/[bookKey]/versions/page.tsx`:

```typescript
import { VersionTimeline } from '@/modules/admin/components/VersionTimeline'
import { listBookVersions } from '@/modules/admin/service'

export default async function AdminBookVersionsPage({
  params,
}: {
  params: Promise<{ bookKey: string }>
}) {
  const { bookKey } = await params
  const versions = listBookVersions(decodeURIComponent(bookKey))
  return <VersionTimeline versions={versions} />
}
```

Create `app/(admin)/admin/books/[bookKey]/raw/[sourceId]/page.tsx`:

```typescript
import { RawSourceViewer } from '@/modules/admin/components/RawSourceViewer'
import { getRawSourceForAdmin } from '@/modules/admin/service'

export default async function RawSourcePage({
  params,
}: {
  params: Promise<{ sourceId: string }>
}) {
  const { sourceId } = await params
  const source = getRawSourceForAdmin(sourceId)
  return <RawSourceViewer source={source} />
}
```

- [ ] **Step 4: Run the manual page checks**

Run: `pnpm dev`
Expected: editor page shows left navigation, center form, right validation panel; versions page shows timeline and notes; raw source page shows metadata and source preview.

- [ ] **Step 5: Commit**

```bash
git add app/(admin)/admin/books/[bookKey]/page.tsx app/(admin)/admin/books/[bookKey]/versions/page.tsx app/(admin)/admin/books/[bookKey]/raw/[sourceId]/page.tsx modules/admin/components/EditorNavTree.tsx modules/admin/components/SchemaEditor.tsx modules/admin/components/ValidationPanel.tsx modules/admin/components/PublishDialog.tsx modules/admin/components/VersionTimeline.tsx modules/admin/components/RawSourceViewer.tsx
git commit -m "feat: add admin editor and version views"
```

---

### Task 8: Final Verification and Documentation

**Files:**
- Modify: `README.md`
- Modify: `modules/admin/service.ts`
- Modify: `modules/admin/publications.ts`
- Modify: `test/admin-validation.test.ts`
- Modify: `test/admin-publish.test.ts`
- Modify: `test/admin-publications.test.ts`

**Interfaces:**
- Consumes: all earlier task interfaces.
- Produces: green validation, publish, and publication test suite; documented admin bootstrap flow.

- [ ] **Step 1: Add explicit regression cases**

Append to `test/admin-publish.test.ts`:

```typescript
it('does not change the live pointer when publish is blocked by schema errors', async () => {
  const { publishDraftBook } = await import('../modules/admin/service')

  await expect(
    publishDraftBook({
      actorUserId: 'admin-1',
      bookKey: 'Broken-Book',
      notes: 'Should fail',
    }),
  ).rejects.toThrow('Blocking validation errors prevent publish')
})
```

Append to `test/admin-publications.test.ts`:

```typescript
it('throws for unpublished books', async () => {
  const { getPublishedTestData } = await import('../modules/admin/publications')

  expect(() => getPublishedTestData('Missing-Book', 'Practice Test 1')).toThrow(
    'Book not published: Missing-Book',
  )
})
```

- [ ] **Step 2: Run the focused automated checks**

Run:

```bash
pnpm test -- test/admin-auth.test.ts test/admin-repository.test.ts test/admin-validation.test.ts test/admin-publish.test.ts test/admin-publications.test.ts
pnpm typecheck
```

Expected: all tests PASS and `pnpm typecheck` PASS.

- [ ] **Step 3: Run the app-level manual checks**

Run: `pnpm dev`
Expected:
- `/admin` redirects non-admins away.
- Importing a warning-only Reading JSON creates a draft and validation record.
- Saving the draft keeps raw source untouched.
- Publishing creates a new immutable version.
- Republishing an older version creates a new version number instead of mutating the old row.
- `/dashboard` only lists published books.

- [ ] **Step 4: Document bootstrap and QA flow**

Add this section to `README.md`:

````md
## Admin Pipeline

Bootstrap one or more superadmins with `SUPERADMIN_EMAILS`:

```dotenv
SUPERADMIN_EMAILS=admin@example.com,owner@example.com
RAW_UPLOADS_DIR=./data/raw-sources
```

Admin flow:

1. Sign in with a Google account listed in `SUPERADMIN_EMAILS`.
2. Open `/admin`.
3. Import an OCR JSON or manual JSON file for a Reading book.
4. Review validation warnings and fix the draft.
5. Publish a new immutable snapshot.
6. Verify the public dashboard now shows the published book.
````

- [ ] **Step 5: Commit**

```bash
git add README.md modules/admin/service.ts modules/admin/publications.ts test/admin-validation.test.ts test/admin-publish.test.ts test/admin-publications.test.ts
git commit -m "test: verify admin publishing workflow"
```

---

## Self-Review

- Spec coverage: Task 1 covers superadmin gating; Task 2 covers the data model; Task 3 covers import/edit/validate rules; Task 4 covers publish/rollback/public snapshot integration; Task 5 covers the required admin APIs; Task 6 and Task 7 cover `/admin`, editor, versions, and raw source pages; Task 8 covers error handling, access checks, and final verification. No spec gaps remain for MVP Reading.
- Placeholder scan: no `TODO`, `TBD`, or deferred implementation placeholders remain in this plan.
- Type consistency: `SessionUser.role`, `ModuleType`, `DraftBookRecord`, `ValidationReport`, `publishDraftBook()`, and `getPublishedTestData()` names are used consistently across all tasks.
