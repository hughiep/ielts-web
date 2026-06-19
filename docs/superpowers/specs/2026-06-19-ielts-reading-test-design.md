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
└────────────┘                   │  ├── /api/attempts        (submit/history)│
                                 │  └── /api/attempts/[id]   (review)       │
                                 │                                            │
                                 │  SQLite (better-sqlite3)                  │
                                 │  ├── users                               │
                                 │  ├── user_providers                      │
                                 │  └── attempts                            │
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

- `/api/attempts/*` protected by auth middleware reading JWT cookie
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
```

### 4.2 Test view

- Test page is a **Server Component** — passage text and questions rendered into HTML at request time, zero client-fetch latency
- User sees passage 1, answers questions, then proceeds to passage 2, etc.
- Navigation between passages is free (tab bar/stepper)
- Interactive question components are Client Components (receives initial data from parent Server Component)
- Answer state managed client-side via React state
- Submit button always enabled (practice mode); clicking it shows a confirmation dialog listing unanswered questions
- On confirm: `POST /api/attempts` → server scores → redirect to review

### 4.3 Review page

- Score summary header (score / total, percentage, time)
- Per-passage review: show each question, user's answer (highlighted green/red), correct answer
- Different display per type (e.g., for summary completion show the word-bank context)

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
| score        | INTEGER | Number correct                                      |
| total        | INTEGER | Total questions                                     |
| answers      | TEXT    | JSON `{qNum: userAnswer}`                           |
| details      | TEXT    | JSON `{qNum: {correct, userAnswer, correctAnswer}}` |
| completed_at | TEXT    | ISO datetime                                        |

Index: `idx_attempts_user` on `user_id`, `idx_attempts_completed` on `completed_at`.

---

## 7. API Endpoints

| Endpoint             | Method | Auth | Purpose                  |
| -------------------- | ------ | ---- | ------------------------ |
| `/api/auth/google`   | GET    | No   | Redirect to Google OAuth |
| `/api/auth/callback` | GET    | No   | Handle OAuth callback    |
| `/api/auth/logout`   | POST   | No   | Clear session            |
| `/api/auth/me`       | GET    | Yes  | Get current user         |

_(Reading data served via Server Components — see Section 3)_
| `/api/attempts` | POST | Yes | Submit & score |
| `/api/attempts` | GET | Yes | User's attempt history |
| `/api/attempts/[id]` | GET | Yes | Single attempt for review |

**Submit endpoint (`POST /api/attempts`) request body:**

```json
{
  "book": "Cambridge-IELTS-1",
  "testId": "Practice Test 1",
  "answers": { "1": "preserve", "2": "F", ... }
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

## 8. Error & Loading States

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

## 9. Dependencies Added

| Package                 | Purpose                                                                          |
| ----------------------- | -------------------------------------------------------------------------------- |
| `better-sqlite3`        | SQLite driver for server-side persistence                                        |
| `@types/better-sqlite3` | Type definitions                                                                 |
| `@heroui/react`         | Tailwind-based UI component library (replaces Radix primitives for new features) |

All other dependencies already present: `next` (framework), `jose` (JWT), `lucide-react` (icons), `tailwindcss` (styling).

---

## 10. Non-goals

- No admin panel or question editing UI
- No listening/speaking/writing modules (future)
- No analytics dashboard
- No offline mode
- No PWA
