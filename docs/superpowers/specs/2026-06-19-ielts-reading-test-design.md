# IELTS Reading Test Web App — Design Spec

## Overview

Single-page application for taking IELTS Reading practice tests. Users authenticate via Google OAuth, select a test, work through passages, submit answers, and review results with detailed feedback. Built on the existing Next.js 16 template with API Routes + SQLite for persistence.

---

## 1. Architecture

```ascii
Browser                          Next.js App (single deployment)
┌────────────┐                   ┌───────────────────────────────────────────┐
│  React 19  │ ◄── Server       │  Server Components (reading data)         │
│  Tailwind  │     Components   │  ├── dashboard/* (book/test listing)      │
│  HeroUI    │     (HTML)       │  └── tests/* (passage + questions)        │
│  Lucide    │                  │                                            │
│            │ ── JSON ──►      │  API Routes (mutations + queries)         │
│            │ ◄── JSON ────    │  ├── /api/auth/*           (OAuth)        │
└────────────┘                   │  ├── /api/attempts/*      (test attempts)│
                                 │  ├── /api/notes/*         (user notes)   │
                                 │  ├── /api/bookmarks/*     (bookmarks)    │
                                 │  └── /api/preferences     (user prefs)   │
                                 │                                            │
                                 │  SQLite (better-sqlite3)                  │
                                 │  ├── users                               │
                                 │  ├── user_providers                      │
                                 │  ├── attempts                            │
                                 │  ├── notes                               │
                                 │  ├── bookmarks                           │
                                 │  └── user_preferences                    │
                                 │                                            │
                                 │  reading/data/ (sibling JSON)            │
                                 └───────────────────────────────────────────┘
```

- Single Next.js deployment handles all concerns
- Reading data lives in sibling `reading/data/` at dev time, mounted into the deployment at build time
- SQLite file written at runtime (no external DB server needed)
- All reading data is read-only (JSON); only user progress is mutable (SQLite)

---

## 2. Auth

### Users table

```sql
CREATE TABLE users (
  id            TEXT PRIMARY KEY,
  email         TEXT NOT NULL UNIQUE,
  name          TEXT,
  avatar        TEXT,
  created_at    TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE user_providers (
  user_id       TEXT NOT NULL REFERENCES users(id),
  provider      TEXT NOT NULL,       -- "google", "github", etc.
  provider_id   TEXT NOT NULL,
  UNIQUE(provider, provider_id)
);
```

- 2-table pattern supports multiple providers per user without schema migrations
- Session managed via JWT stored in httpOnly cookie; signed with `jose` (already in deps)

### Endpoints

| Method | Path                 | Purpose                                                         |
| ------ | -------------------- | --------------------------------------------------------------- |
| GET    | `/api/auth/google`   | Redirect to Google OAuth consent screen                         |
| GET    | `/api/auth/callback` | OAuth callback → upsert user → set JWT cookie → redirect to app |
| POST   | `/api/auth/logout`   | Clear JWT cookie                                                |
| GET    | `/api/auth/me`       | Return current user or 401                                      |

### Middleware

- `/api/attempts/*`, `/api/notes/*`, `/api/bookmarks/*`, `/api/preferences`, and `/api/trends` protected by auth middleware reading JWT cookie
- Server Components for reading data check auth via `getServerSession()` before rendering (redirect to login if unauthenticated)

---

## 3. Reading Data

Data follows the structure defined in `reading/DATA_STRUCTURE.md`: JSON files organized by book, each containing 4 tests × 3 passages with question sections typed by format (summary completion, multiple choice, YNTNG, TFNG, matching, heading match, diagram label, etc.).

### Serving

Reading data is loaded via **Server Components** (not API routes):

- `page.tsx` in `app/(dashboard)/tests/[book]/[testId]/page.tsx` is a Server Component that reads the JSON directly from disk and renders passage content into HTML
- No client-side fetch needed for passages → zero round-trip latency, content arrives pre-rendered
- Diagram images served as static files via Next.js `Image` component or `/public` symlink
- Book/test listing pages are also Server Components reading the JSON directly

**Performance:**

- JSON loaded at server startup and cached in memory for the lifetime of the process
- In development, file is read fresh on each request to pick up data changes

### Data access layer

A shared server-side utility module (`modules/reading/data.ts`) encapsulates reading the JSON, looking up books, tests, and passages — used by Server Components and by API routes (for scoring).

```typescript
// modules/reading/data.ts (server-only)
export function getBooks(): Book[]
export function getTests(bookId: string): TestSummary[]
export function getTestData(bookId: string, testId: string): TestData
export function getDiagramUrl(bookId: string, filename: string): string
```

- Images served as static files

---

## 4. User Journey & Pages

### 4.1 Page tree

```
/ → redirect to /dashboard
/auth/google → OAuth flow
/dashboard → Book list
/dashboard/[book] → Test list
/tests/[book]/[testId] → Test view (3 passages, one at a time)
/history → Attempt history table
/history/[attemptId] → Review: score summary + per-question breakdown
/insights → Performance trend charts
/bookmarks → Saved questions/passages
```

### 4.2 Test view

- Test page is a **Server Component** — passage text and questions rendered into HTML at request time, zero client-fetch latency
- User sees passage 1, answers questions, then proceeds to passage 2, etc.
- Navigation between passages is free (tab bar/stepper)
- Interactive question components are Client Components (receives initial data from parent Server Component)
- Answer state managed client-side via React state
- Answers auto-save locally immediately, then sync to the in-progress attempt on the server with a debounce
- Submit button always enabled (practice mode); clicking it shows a confirmation dialog listing unanswered questions
- On confirm: `POST /api/attempts/[id]/submit` → server scores → redirect to review

### 4.3 Review page

- Score summary header (score / total, percentage, time)
- Per-passage review: show each question, user's answer (highlighted green/red), correct answer
- Different display per type (e.g., for summary completion show the word-bank context)

### 4.4 Personalization pages

- `/insights` computes score trends from attempts over time; no separate trend storage is needed
- `/bookmarks` lists saved passages/questions and links back into the test/review context
- Notes are shown inline on passage/question review and editable from the test/review UI
- Theme preference is stored per user and applied at layout level

---

## 5. Question Types & UI Components

### 5.1 Type → Component mapping

| Type                  | Component            | Input                              |
| --------------------- | -------------------- | ---------------------------------- |
| `SUMMARY_COMPLETION`  | SummaryCompletionUI  | Select from word bank dropdown     |
| `TABLE_COMPLETION`    | TableCompletionUI    | Text input per cell                |
| `SENTENCE_COMPLETION` | SentenceCompletionUI | Text input inline                  |
| `FLOW_CHART`          | FlowChartUI          | Select or type per box             |
| `MULTIPLE_CHOICE`     | MultipleChoiceUI     | Radio (single) or checkbox (multi) |
| `MATCHING`            | MatchingUI           | Dropdown per item                  |
| `HEADING_MATCH`       | HeadingMatchUI       | Dropdown per paragraph             |
| `YNTNG`               | YntngUI              | 3 radio: Yes / No / Not Given      |
| `TFNG`                | TfngUI               | 3 radio: True / False / Not Given  |
| `DIAGRAM_LABEL`       | DiagramLabelUI       | Image + labelled input pins        |
| `CLASSIFICATION`      | ClassificationUI     | Dropdown per item                  |
| `SHORT_ANSWER`        | ShortAnswerUI        | Text input per question            |

### 5.2 QuestionRenderer

Single component that receives `section: QuestionSection` and renders the appropriate sub-component. Sub-components share a common interface:

```typescript
interface QuestionUIProps {
  section: QuestionSection
  answers: Record<number, string>
  onAnswer: (questionNumber: number, value: string) => void
  disabled?: boolean // true in review mode
}
```

---

## 6. Data Models (SQLite)

### users

| Column     | Type | Notes               |
| ---------- | ---- | ------------------- |
| id         | TEXT | UUID, PK            |
| email      | TEXT | Unique              |
| name       | TEXT | From Google profile |
| avatar     | TEXT | Google avatar URL   |
| created_at | TEXT | ISO datetime        |

### user_providers

| Column      | Type | Notes                         |
| ----------- | ---- | ----------------------------- |
| user_id     | TEXT | FK → users(id)                |
| provider    | TEXT | e.g. "google"                 |
| provider_id | TEXT | ID from provider              |
|             |      | UNIQUE(provider, provider_id) |

### attempts

| Column       | Type    | Notes                                               |
| ------------ | ------- | --------------------------------------------------- |
| id           | TEXT    | UUID, PK                                            |
| user_id      | TEXT    | FK → users(id)                                      |
| book         | TEXT    | e.g. "Cambridge-IELTS-1"                            |
| test_id      | TEXT    | e.g. "Practice Test 1"                              |
| status       | TEXT    | "in_progress" / "completed" / "expired"           |
| score        | INTEGER | NULL until submitted; number correct after scoring  |
| total        | INTEGER | Total questions                                     |
| answers      | TEXT    | JSON `{qNum: userAnswer}`; draft during test        |
| details      | TEXT    | NULL until submitted; JSON per-question result      |
| started_at   | TEXT    | ISO datetime when attempt starts                    |
| completed_at | TEXT    | NULL until submitted; ISO datetime when submitted   |
| time_limit   | INTEGER | Seconds, default 3600 for full Reading test         |

Index: `idx_attempts_user` on `user_id`, `idx_attempts_completed` on `completed_at`, `idx_attempts_active` on `(user_id, book, test_id, status)`.

### user_preferences

| Column        | Type    | Notes                        |
| ------------- | ------- | ---------------------------- |
| user_id       | TEXT    | PK, FK → users(id)           |
| theme         | TEXT    | "light" / "dark" / "system"  |
| timer_enabled | INTEGER | 0 or 1                       |
| font_size     | TEXT    | "small" / "medium" / "large" |
| updated_at    | TEXT    | ISO datetime                 |

### notes

| Column          | Type    | Notes                                                      |
| --------------- | ------- | ---------------------------------------------------------- |
| id              | TEXT    | UUID, PK                                                   |
| user_id         | TEXT    | FK → users(id)                                             |
| book            | TEXT    |                                                            |
| test_id         | TEXT    |                                                            |
| passage_id      | INTEGER | 1-based passage number                                     |
| question_number | INTEGER | NULL if note is for passage-level, not a specific question |
| text            | TEXT    | Note content                                               |
| created_at      | TEXT    | ISO datetime                                               |
| updated_at      | TEXT    | ISO datetime                                               |

Index: `idx_notes_user_book` on `(user_id, book, test_id)`.

### bookmarks

| Column          | Type    | Notes                             |
| --------------- | ------- | --------------------------------- |
| id              | TEXT    | UUID, PK                          |
| user_id         | TEXT    | FK → users(id)                    |
| book            | TEXT    |                                   |
| test_id         | TEXT    |                                   |
| passage_id      | INTEGER | NULL if bookmarking entire test   |
| question_number | INTEGER | NULL if bookmarking whole passage |
| created_at      | TEXT    | ISO datetime                      |

UNIQUE(user_id, book, test_id, passage_id, question_number).

---

## 7. API Endpoints

| Endpoint             | Method | Auth | Purpose                  |
| -------------------- | ------ | ---- | ------------------------ |
| `/api/auth/google`   | GET    | No   | Redirect to Google OAuth |
| `/api/auth/callback` | GET    | No   | Handle OAuth callback    |
| `/api/auth/logout`   | POST   | No   | Clear session            |
| `/api/auth/me`       | GET    | Yes  | Get current user         |

_(Reading data served via Server Components — see Section 3)_

### Attempts

| Endpoint                       | Method | Auth | Purpose                                      |
| ------------------------------ | ------ | ---- | -------------------------------------------- |
| `/api/attempts/start`          | POST   | Yes  | Create or resume an in-progress attempt      |
| `/api/attempts/[id]/answers`   | PUT    | Yes  | Auto-save draft answers                      |
| `/api/attempts/[id]/submit`    | POST   | Yes  | Submit, score, and complete an attempt       |
| `/api/attempts`                | GET    | Yes  | User's attempt history                       |
| `/api/attempts/[id]`           | GET    | Yes  | Single attempt for review or resume          |

### Personalization

| Endpoint           | Method | Auth | Purpose                 |
| ------------------ | ------ | ---- | ----------------------- |
| `/api/preferences` | GET    | Yes  | Get user preferences    |
| `/api/preferences` | PUT    | Yes  | Update user preferences |

| Endpoint          | Method | Auth | Purpose                                                                     |
| ----------------- | ------ | ---- | --------------------------------------------------------------------------- |
| `/api/notes`      | GET    | Yes  | List notes for a test/passage (query params: `book`, `testId`, `passageId`) |
| `/api/notes`      | POST   | Yes  | Create a note                                                               |
| `/api/notes/[id]` | PUT    | Yes  | Update a note                                                               |
| `/api/notes/[id]` | DELETE | Yes  | Delete a note                                                               |

| Endpoint              | Method | Auth | Purpose                 |
| --------------------- | ------ | ---- | ----------------------- |
| `/api/bookmarks`      | GET    | Yes  | List bookmarks for user |
| `/api/bookmarks`      | POST   | Yes  | Toggle/add a bookmark   |
| `/api/bookmarks/[id]` | DELETE | Yes  | Remove a bookmark       |

### Trends

| Endpoint      | Method | Auth | Purpose                                                                             |
| ------------- | ------ | ---- | ----------------------------------------------------------------------------------- |
| `/api/trends` | GET    | Yes  | Score history over time (computed from attempts table — no separate storage needed) |

**Start endpoint (`POST /api/attempts/start`) request body:**

```json
{
  "book": "Cambridge-IELTS-1",
  "testId": "Practice Test 1",
  "timeLimit": 3600
}
```

**Draft-save endpoint (`PUT /api/attempts/[id]/answers`) request body:**

```json
{
  "answers": { "1": "preserve", "2": "F" }
}
```

**Submit endpoint (`POST /api/attempts/[id]/submit`) request body:**

```json
{
  "answers": { "1": "preserve", "2": "F", "3": "chance" }
}
```

**Response:**

```json
{
  "id": "uuid",
  "score": 35,
  "total": 40,
  "details": {
    "1": {
      "correct": true,
      "userAnswer": "preserve",
      "correctAnswer": "preserve"
    },
    "2": { "correct": false, "userAnswer": "A", "correctAnswer": "F" }
  }
}
```

---

## 8. Attempt Lifecycle, Timer, and Auto-save

### Attempt lifecycle

1. User opens a test page.
2. Client calls `POST /api/attempts/start` with `book`, `testId`, and `timeLimit`.
3. Server returns an existing `in_progress` attempt for that user/test if one exists; otherwise creates a new attempt with `started_at`.
4. Client renders countdown from `started_at + time_limit`.
5. Each answer updates React state immediately, writes to localStorage immediately, and syncs to `PUT /api/attempts/[id]/answers` with a debounce.
6. Refresh/crash restores from server draft answers first; localStorage can fill gaps if the last debounce did not finish.
7. Submit scores against the read-only JSON answer key and marks attempt as `completed`.
8. If time expires, client auto-submits current answers; server marks attempt as `expired` if submitted after the allowed window.

### Trust model

- Server `started_at` is authoritative for elapsed time.
- Client timer is display-only.
- localStorage is a fast recovery layer, not the source of truth.
- Server draft answers are the source of truth for in-progress recovery across refreshes and devices.

---

## 9. Personalization

### Notes

- Users can write notes at passage level or question level.
- Notes show inline on test/review pages.
- Notes are private to the user.

### Bookmarks

- Users can bookmark a test, passage, or question.
- Bookmarks are listed on `/bookmarks` and link back to the related test/review context.

### Performance trends

- `/insights` displays score over time, average score, best score, and recent attempts.
- Trends are computed from `attempts`; no separate analytics table is needed.

### Theme and display preferences

- User can choose `light`, `dark`, or `system` theme.
- Font size and timer preference are stored in `user_preferences`.

---

## 10. Error & Loading States

**Per-page patterns:**

| State     | UI                                              |
| --------- | ----------------------------------------------- |
| Loading   | Skeleton placeholders (shapes matching content) |
| Empty     | Informational message + guidance                |
| Error     | AlertCard with message + "Try again" button     |
| Not found | Redirect to dashboard + toast                   |

**Submit modal:**

| State        | UI                                                                    |
| ------------ | --------------------------------------------------------------------- |
| Confirmation | Dialog: "N câu chưa trả lời: [1, 4, 7]. Nộp bài?" + [Cancel] [Submit] |
| Submitting   | Button shows spinner + "Đang chấm..."                                 |
| Success      | Redirect to `/history/[attemptId]`                                    |
| Error        | Toast error + re-enable button                                        |

---

## 11. Dependencies Added

| Package                 | Purpose                                                                          |
| ----------------------- | -------------------------------------------------------------------------------- |
| `better-sqlite3`        | SQLite driver for server-side persistence                                        |
| `@types/better-sqlite3` | Type definitions                                                                 |
| `@heroui/react`         | Tailwind-based UI component library (replaces Radix primitives for new features) |

All other dependencies already present: `next` (framework), `jose` (JWT), `lucide-react` (icons), `tailwindcss` (styling).

---

## 12. Non-goals

- No admin panel or question editing UI
- No listening/speaking/writing modules (future)
- No admin analytics dashboard; user-facing score trends are included
- No offline mode
- No PWA
