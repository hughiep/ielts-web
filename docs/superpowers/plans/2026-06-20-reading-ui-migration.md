# IELTS Reading UI Migration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Migrate generated IELTS Reading exam UI into main Next.js app while keeping `Redesign IELTS Reading App/` read-only.

**Architecture:** Keep data loading and attempt APIs unchanged. Add focused UI helper functions for testable formatting/counting, then replace Reading test screen with full-height exam shell: compact header, timer, progress, split passage/questions panes, bottom notes tray, and migrated question row styling. Use main project stack instead of copying generated shadcn/Radix code wholesale.

**Tech Stack:** Next.js 16.1.0, React 19.2.3, TypeScript 5.9.2, Tailwind CSS 4.1.11, HeroUI 3.2.1, lucide-react 0.539.0, Vitest 4.1.9, optional `react-resizable-panels` 2.1.7.

## Global Constraints

- Do not modify any file under `Redesign IELTS Reading App/`.
- Preserve current attempt lifecycle: `POST /api/attempts/start` then `POST /api/attempts/[attemptId]/submit`.
- Preserve current Reading data source: `READING_DATA_DIR`, `modules/reading/data.ts`, and `modules/reading/types.ts`.
- Use existing Next.js app router route: `app/(dashboard)/tests/[book]/[testId]/page.tsx`.
- Keep generated code as visual reference only; implement equivalent UI with project tech stack.
- Default verification commands: `pnpm test`, `pnpm typecheck`, `pnpm build`.

---

## File Structure

- Modify: `package.json` and `pnpm-lock.yaml` for `react-resizable-panels` only if using real resizable split.
- Modify: `app/globals.css` for Figma-compatible color/font tokens.
- Create: `modules/reading/components/exam-ui.ts` for pure helper functions shared by test screen and unit tests.
- Create: `test/reading-ui.test.ts` for helper coverage.
- Modify: `modules/reading/data.ts` to preserve readable passage paragraph breaks instead of flattening all whitespace.
- Modify: `modules/reading/components/TestClient.tsx` to own exam shell, timer, tabs, submit modal, and split layout.
- Modify: `modules/reading/components/PassagePanel.tsx` to render toolbar + paragraphs in scrollable pane style.
- Modify: `modules/reading/components/questions/QuestionRenderer.tsx` only if helper exports need shared question-number logic.
- Modify: `modules/reading/components/questions/TextQuestion.tsx`, `ChoiceQuestion.tsx`, `MatchingQuestion.tsx`, `StatementQuestion.tsx`, and `DiagramQuestion.tsx` for migrated question rows.
- Modify: `modules/reading/components/NotesPanel.tsx` only to fit bottom tray UI if needed.

Reference files, read-only:
- `Redesign IELTS Reading App/src/app/App.tsx:L526-L729` for shell/layout.
- `Redesign IELTS Reading App/src/app/App.tsx:L280-L424` for question rows.
- `Redesign IELTS Reading App/src/app/App.tsx:L752-L807` for submit modal.
- `Redesign IELTS Reading App/src/styles/theme.css:L3-L42` for tokens.

---

### Task 1: Theme Tokens and UI Helpers

**Files:**
- Modify: `app/globals.css`
- Create: `modules/reading/components/exam-ui.ts`
- Create: `test/reading-ui.test.ts`

**Interfaces:**
- Consumes: `QuestionSection` from `modules/reading/types.ts`.
- Produces: `questionNumbersForSection(section: QuestionSection): number[]`, `passageParagraphs(text: string): string[]`, `badgeColorForType(type: QuestionSection['type']): BadgeColor`, `formatCountdown(seconds: number): string`, `answerProgress(numbers: number[], answers: Record<number, string>): { answered: number; total: number; percent: number }`.

- [ ] **Step 1: Write failing helper tests**

Create `test/reading-ui.test.ts`:

```ts
import { describe, expect, it } from 'vitest'

import {
  answerProgress,
  badgeColorForType,
  formatCountdown,
  passageParagraphs,
  questionNumbersForSection,
} from '@/modules/reading/components/exam-ui'
import type { QuestionSection } from '@/modules/reading/types'

describe('reading exam ui helpers', () => {
  it('collects item, statement, and answer-map question numbers without duplicates', () => {
    const section: QuestionSection = {
      range: '9-14',
      type: 'MATCHING',
      instruction: 'Match each item.',
      items: [
        { number: 9, text: 'First item', answer: 'A' },
        { text: 'Second item', answer: 'B' },
      ],
      statements: [{ number: 12, text: 'Statement', answer: 'YES' }],
      answers: { '14': 'C' },
    }

    expect(questionNumbersForSection(section)).toEqual([9, 10, 12, 14])
  })

  it('keeps paragraph breaks for readable passage rendering', () => {
    expect(passageParagraphs('Title\n\nFirst paragraph.\n\nSecond paragraph.')).toEqual([
      'Title',
      'First paragraph.',
      'Second paragraph.',
    ])
  })

  it('formats countdown and computes answer progress', () => {
    expect(formatCountdown(3599)).toBe('59:59')
    expect(answerProgress([1, 2, 3], { 1: 'fire', 2: ' ', 3: 'YES' })).toEqual({
      answered: 2,
      total: 3,
      percent: 67,
    })
  })

  it('maps question types to generated-ui badge colors', () => {
    expect(badgeColorForType('SUMMARY_COMPLETION')).toBe('blue')
    expect(badgeColorForType('MATCHING')).toBe('amber')
    expect(badgeColorForType('TFNG')).toBe('green')
    expect(badgeColorForType('MULTIPLE_CHOICE')).toBe('purple')
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm test test/reading-ui.test.ts`

Expected: FAIL with module not found for `@/modules/reading/components/exam-ui`.

- [ ] **Step 3: Implement helper functions**

Create `modules/reading/components/exam-ui.ts`:

```ts
import type { QuestionSection } from '@/modules/reading/types'

export type BadgeColor = 'blue' | 'amber' | 'green' | 'purple'

export const BADGE_STYLES: Record<BadgeColor, { wrapper: string; badge: string; number: string }> = {
  blue: {
    wrapper: 'border-blue-100 bg-blue-50',
    badge: 'bg-blue-100 text-blue-700',
    number: 'bg-blue-100 text-blue-700',
  },
  amber: {
    wrapper: 'border-amber-100 bg-amber-50',
    badge: 'bg-amber-100 text-amber-700',
    number: 'bg-amber-100 text-amber-700',
  },
  green: {
    wrapper: 'border-emerald-100 bg-emerald-50',
    badge: 'bg-emerald-100 text-emerald-700',
    number: 'bg-emerald-100 text-emerald-700',
  },
  purple: {
    wrapper: 'border-purple-100 bg-purple-50',
    badge: 'bg-purple-100 text-purple-700',
    number: 'bg-purple-100 text-purple-700',
  },
}

export function getRangeStart(range: string) {
  const [start] = range.split('-')
  const value = Number(start)

  return Number.isFinite(value) ? value : 0
}

export function getItemNumber(section: QuestionSection, index: number) {
  const number = section.items?.[index]?.number

  return typeof number === 'number' ? number : getRangeStart(section.range) + index
}

export function getFallbackNumbers(section: QuestionSection) {
  return Object.keys(section.answers || {})
    .map(Number)
    .filter((number) => Number.isFinite(number))
    .sort((a, b) => a - b)
}

export function questionNumbersForSection(section: QuestionSection) {
  const numbers = [
    ...(section.items || []).map((_, index) => getItemNumber(section, index)),
    ...(section.statements || []).map((item) => item.number),
    ...getFallbackNumbers(section),
  ]

  return [...new Set(numbers)].sort((a, b) => a - b)
}

export function passageParagraphs(text: string) {
  return text
    .split(/\n{2,}/)
    .map((paragraph) => paragraph.replace(/\s+/g, ' ').trim())
    .filter(Boolean)
}

export function formatCountdown(seconds: number) {
  const safeSeconds = Math.max(0, seconds)
  const minutes = Math.floor(safeSeconds / 60).toString().padStart(2, '0')
  const remainder = (safeSeconds % 60).toString().padStart(2, '0')

  return `${minutes}:${remainder}`
}

export function answerProgress(numbers: number[], answers: Record<number, string>) {
  const answered = numbers.filter((number) => answers[number]?.trim()).length
  const total = numbers.length
  const percent = total ? Math.round((answered / total) * 100) : 0

  return { answered, total, percent }
}

export function badgeColorForType(type: QuestionSection['type']): BadgeColor {
  if (type === 'MATCHING' || type === 'HEADING_MATCH' || type === 'CLASSIFICATION') return 'amber'
  if (type === 'YNTNG' || type === 'TFNG') return 'green'
  if (type === 'MULTIPLE_CHOICE') return 'purple'

  return 'blue'
}
```

- [ ] **Step 4: Migrate theme tokens**

Replace `app/globals.css` with:

```css
@import 'tailwindcss';
@import '@heroui/react/styles';

:root {
  --background: #f4f6f9;
  --foreground: #18181b;
  --card: #ffffff;
  --primary: #0485f7;
  --primary-foreground: #ffffff;
  --secondary: #eff6ff;
  --secondary-foreground: #1d4ed8;
  --muted: #f1f5f9;
  --muted-foreground: #71717a;
  --accent: #e0f2fe;
  --accent-foreground: #0369a1;
  --destructive: #d4183d;
  --border: rgba(0, 0, 0, 0.1);
  --input-background: #f3f3f5;
}

@theme inline {
  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --color-card: var(--card);
  --color-primary: var(--primary);
  --color-primary-foreground: var(--primary-foreground);
  --color-secondary: var(--secondary);
  --color-secondary-foreground: var(--secondary-foreground);
  --color-muted: var(--muted);
  --color-muted-foreground: var(--muted-foreground);
  --color-accent: var(--accent);
  --color-accent-foreground: var(--accent-foreground);
  --color-destructive: var(--destructive);
  --color-border: var(--border);
  --color-input-background: var(--input-background);
}

* {
  border-color: var(--border);
}

html,
body {
  min-height: 100%;
}

body {
  color: var(--foreground);
  background: var(--background);
  font-family: Inter, Arial, Helvetica, sans-serif;
}
```

- [ ] **Step 5: Run helper tests**

Run: `pnpm test test/reading-ui.test.ts`

Expected: PASS for 4 tests.

- [ ] **Step 6: Commit**

```bash
git add app/globals.css modules/reading/components/exam-ui.ts test/reading-ui.test.ts
git commit -m "feat: add reading exam ui helpers"
```

---

### Task 2: Preserve Passage Paragraphs

**Files:**
- Modify: `modules/reading/data.ts:97-106`
- Modify: `modules/reading/components/PassagePanel.tsx`
- Test: `test/reading-ui.test.ts`

**Interfaces:**
- Consumes: `passageParagraphs(text: string): string[]` from Task 1.
- Produces: passage text containing blank-line paragraph boundaries for `PassagePanel`.

- [ ] **Step 1: Add regression test for paragraph preservation**

Append to `test/reading-ui.test.ts`:

```ts
import { normalizePassageText } from '@/modules/reading/data'

describe('reading data text normalization', () => {
  it('preserves blank lines between passage paragraphs', () => {
    const raw = 'Title\n\nFirst   paragraph with\nwrapped text.\n\nSecond paragraph.'

    expect(normalizePassageText(raw)).toBe('Title\n\nFirst paragraph with wrapped text.\n\nSecond paragraph.')
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm test test/reading-ui.test.ts`

Expected: FAIL because `normalizePassageText` is not exported.

- [ ] **Step 3: Export paragraph-preserving normalizer**

In `modules/reading/data.ts`, add after `normalizeWhitespace`:

```ts
export function normalizePassageText(value: string) {
  return value
    .split(/\n{2,}/)
    .map((paragraph) => normalizeWhitespace(paragraph))
    .filter(Boolean)
    .join('\n\n')
}
```

Then change `normalizeBook` passage mapping from:

```ts
text: normalizeWhitespace(passage.text),
```

to:

```ts
text: normalizePassageText(passage.text),
```

- [ ] **Step 4: Update PassagePanel render**

Replace `modules/reading/components/PassagePanel.tsx` with:

```tsx
import { Bookmark, BookmarkCheck } from 'lucide-react'

import type { Passage } from '@/modules/reading/types'

import { passageParagraphs } from './exam-ui'

interface PassagePanelProps {
  book: string
  passage: Passage
  testId: string
  isBookmarked?: boolean
  onToggleBookmark?: () => void
}

export function PassagePanel({ passage, isBookmarked, onToggleBookmark }: PassagePanelProps) {
  const paragraphs = passageParagraphs(passage.text)
  const bookmarked = Boolean(isBookmarked)

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <div className="flex shrink-0 items-center justify-between border-b border-border bg-white px-4 py-2">
        <div className="min-w-0">
          <p className="truncate text-[10px] font-semibold uppercase tracking-wider text-primary">Reading Passage {passage.passage}</p>
          <p className="truncate text-xs text-muted-foreground">{passage.title}</p>
        </div>
        <button
          className={`flex shrink-0 items-center gap-1 rounded-lg border px-2 py-1 text-xs transition-colors ${
            bookmarked
              ? 'border-amber-200 bg-amber-50 text-amber-600'
              : 'border-border text-muted-foreground hover:border-amber-300 hover:text-amber-500'
          }`}
          disabled={!onToggleBookmark}
          onClick={onToggleBookmark || undefined}
          type="button"
        >
          {bookmarked ? <BookmarkCheck size={11} /> : <Bookmark size={11} />}
          {bookmarked ? 'Saved' : 'Save'}
        </button>
      </div>

      <div className="flex-1 overflow-y-auto">
        <article className="mx-auto max-w-2xl px-6 py-5">
          <p className="mb-3 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            You should spend about 20 minutes on Questions based on Reading Passage {passage.passage} below.
          </p>
          {paragraphs.map((paragraph, index) => (
            <p
              className={`text-sm leading-[1.85] tracking-wide text-foreground ${index === 0 ? 'mb-3 text-base font-bold' : 'mb-3'}`}
              key={`${passage.passage}-${index}`}
            >
              {paragraph}
            </p>
          ))}
        </article>
      </div>
    </div>
  )
}
```

- [ ] **Step 5: Run targeted tests and typecheck**

Run: `pnpm test test/reading-ui.test.ts`

Expected: PASS.

Run: `pnpm typecheck`

Expected: PASS. `isBookmarked` and `onToggleBookmark` are optional in this task so existing `TestClient` call remains valid until Task 3 wires real state.

- [ ] **Step 6: Commit**

```bash
git add modules/reading/data.ts modules/reading/components/PassagePanel.tsx test/reading-ui.test.ts
git commit -m "feat: preserve reading passage paragraphs"
```

---

### Task 3: Full-Height Exam Shell

**Files:**
- Modify: `package.json`
- Modify: `pnpm-lock.yaml`
- Modify: `modules/reading/components/TestClient.tsx`
- Test: `test/reading-ui.test.ts`

**Interfaces:**
- Consumes: `questionNumbersForSection`, `answerProgress`, `formatCountdown`, `PassagePanel` props from Tasks 1-2.
- Produces: full-height exam shell with header, tabs, timer, progress bar, split panes, submit modal, and bottom notes tray.

- [ ] **Step 1: Install split-panel dependency**

Run: `pnpm add react-resizable-panels@2.1.7`

Expected: `package.json` contains `"react-resizable-panels": "2.1.7"` or compatible semver, and `pnpm-lock.yaml` updates.

- [ ] **Step 2: Add shell progress test**

Append to existing `describe('reading exam ui helpers', ...)` block in `test/reading-ui.test.ts`:

```ts
  it('computes zero progress for empty tests without division errors', () => {
    expect(answerProgress([], {})).toEqual({ answered: 0, total: 0, percent: 0 })
  })
```

- [ ] **Step 3: Run test to verify current helpers still pass**

Run: `pnpm test test/reading-ui.test.ts`

Expected: PASS.

- [ ] **Step 4: Replace TestClient shell**

Replace `modules/reading/components/TestClient.tsx` with:

```tsx
'use client'

import { Modal, useOverlayState } from '@heroui/react'
import {
  BarChart2,
  BookOpen,
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  History,
  LayoutDashboard,
  Send,
  StickyNote,
  User,
  X,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Panel, PanelGroup, PanelResizeHandle } from 'react-resizable-panels'

import type { QuestionSection, ReadingTest } from '@/modules/reading/types'

import { BookmarkButton } from './BookmarkButton'
import { NotesPanel } from './NotesPanel'
import { PassagePanel } from './PassagePanel'
import { answerProgress, formatCountdown, questionNumbersForSection } from './exam-ui'
import { QuestionRenderer } from './questions/QuestionRenderer'

const TIME_LIMIT_SECONDS = 60 * 60

interface SubmitResult {
  id: string
  score: number
  total: number
}

function sectionNumbers(section: QuestionSection) {
  return questionNumbersForSection(section)
}

export function TestClient({ book, test }: { book: string; test: ReadingTest }) {
  const [answers, setAnswers] = useState<Record<number, string>>({})
  const [activePassage, setActivePassage] = useState(0)
  const [attemptId, setAttemptId] = useState<string | null>(null)
  const [isStarting, setIsStarting] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [unanswered, setUnanswered] = useState<number[]>([])
  const [result, setResult] = useState<SubmitResult | null>(null)
  const [seconds, setSeconds] = useState(TIME_LIMIT_SECONDS)
  const [noteOpen, setNoteOpen] = useState(false)
  const [navOpen, setNavOpen] = useState(false)
  const [bookmarkedPassages, setBookmarkedPassages] = useState<Set<number>>(new Set())
  const [showSubmitSummary, setShowSubmitSummary] = useState(false)
  const unansweredModal = useOverlayState({
    isOpen: unanswered.length > 0,
    onOpenChange: (open) => {
      if (!open) setUnanswered([])
    },
  })

  const passage = test.passages[activePassage]
  const allQuestionNumbers = test.passages.flatMap((item) => item.questions.flatMap(sectionNumbers))
  const allProgress = answerProgress(allQuestionNumbers, answers)
  const passageNumbers = passage.questions.flatMap(sectionNumbers)
  const passageProgress = answerProgress(passageNumbers, answers)
  const timerLow = seconds < 300
  const previousPassage = test.passages[activePassage - 1]
  const nextPassage = test.passages[activePassage + 1]

  useEffect(() => {
    let cancelled = false

    async function start() {
      setIsStarting(true)
      setError(null)

      const response = await fetch('/api/attempts/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ book, testId: test.test, timeLimit: TIME_LIMIT_SECONDS }),
      })

      if (!response.ok) throw new Error('Could not start this attempt.')

      const data = (await response.json()) as { id: string }
      if (!cancelled) setAttemptId(data.id)
    }

    start()
      .catch((startError: unknown) => {
        if (!cancelled) setError(startError instanceof Error ? startError.message : 'Could not start this attempt.')
      })
      .finally(() => {
        if (!cancelled) setIsStarting(false)
      })

    return () => {
      cancelled = true
    }
  }, [book, test.test])

  useEffect(() => {
    const id = window.setInterval(() => setSeconds((current) => Math.max(0, current - 1)), 1000)

    return () => window.clearInterval(id)
  }, [])

  function updateAnswer(number: number, value: string) {
    setAnswers((current) => ({ ...current, [number]: value }))
  }

  function togglePassageBookmark() {
    setBookmarkedPassages((current) => {
      const next = new Set(current)
      if (next.has(passage.passage)) next.delete(passage.passage)
      else next.add(passage.passage)
      return next
    })
  }

  async function submit() {
    if (!attemptId) {
      setError('Attempt is not ready yet.')
      return
    }

    setIsSubmitting(true)
    setError(null)

    try {
      const response = await fetch(`/api/attempts/${attemptId}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ answers }),
      })

      if (!response.ok) throw new Error('Could not submit this attempt.')

      const data = (await response.json()) as SubmitResult
      setResult(data)
      setUnanswered([])
      setShowSubmitSummary(false)
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Could not submit this attempt.')
    } finally {
      setIsSubmitting(false)
    }
  }

  function requestSubmit() {
    const missing = allQuestionNumbers.filter((number) => !answers[number]?.trim())
    if (missing.length > 0) {
      setUnanswered(missing)
      return
    }

    setShowSubmitSummary(true)
  }

  return (
    <div className="flex h-[calc(100vh-2rem)] flex-col overflow-hidden rounded-3xl border border-border bg-background shadow-sm">
      <header className="z-20 shrink-0 border-b border-border bg-white shadow-sm">
        <div className="flex h-12 items-center gap-3 px-4">
          <div className="flex shrink-0 items-center gap-2">
            <div className="flex h-6 w-6 items-center justify-center rounded-md bg-primary">
              <BookOpen className="text-white" size={12} />
            </div>
            <div className="hidden sm:block">
              <p className="text-[11px] leading-none text-muted-foreground">{book}</p>
              <p className="mt-0.5 text-sm font-semibold leading-none text-foreground">{test.test}</p>
            </div>
          </div>

          <div className="h-6 w-px shrink-0 bg-border" />

          <div className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto">
            {test.passages.map((item, index) => {
              const numbers = item.questions.flatMap(sectionNumbers)
              const progress = answerProgress(numbers, answers)
              const active = index === activePassage

              return (
                <button
                  className={`relative flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium transition-all ${
                    active ? 'bg-primary text-white shadow-sm' : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                  }`}
                  key={item.passage}
                  onClick={() => setActivePassage(index)}
                  type="button"
                >
                  {bookmarkedPassages.has(item.passage) ? <BookmarkCheck className={active ? 'text-white/80' : 'text-amber-500'} size={11} /> : null}
                  Passage {item.passage}
                  <span className={`rounded px-1 text-[10px] font-semibold ${active ? 'bg-white/20 text-white' : 'bg-muted text-muted-foreground'}`}>
                    {progress.answered}/{progress.total}
                  </span>
                </button>
              )
            })}
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <div className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1 font-mono text-sm font-semibold ${timerLow ? 'bg-red-50 text-red-600' : 'bg-muted text-foreground'}`}>
              <Clock className={timerLow ? 'text-red-500' : 'text-muted-foreground'} size={12} />
              {formatCountdown(seconds)}
            </div>

            <div className="relative">
              <button
                className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                onClick={() => setNavOpen((open) => !open)}
                type="button"
              >
                <User size={15} />
              </button>
              {navOpen ? (
                <div className="absolute right-0 top-10 z-50 w-44 overflow-hidden rounded-xl border border-border bg-white shadow-lg">
                  {[
                    { icon: LayoutDashboard, label: 'Dashboard' },
                    { icon: History, label: 'History' },
                    { icon: BarChart2, label: 'Insights' },
                    { icon: Bookmark, label: 'Bookmarks' },
                  ].map(({ icon: Icon, label }) => (
                    <button
                      className="flex w-full items-center gap-2.5 px-3 py-2 text-sm text-foreground transition-colors hover:bg-muted/60"
                      key={label}
                      onClick={() => setNavOpen(false)}
                      type="button"
                    >
                      <Icon className="text-muted-foreground" size={14} />
                      {label}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>

            <button
              className="flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-primary/90 disabled:opacity-50"
              disabled={isStarting || isSubmitting || !!result}
              onClick={requestSubmit}
              type="button"
            >
              <Send size={12} />
              <span className="hidden sm:inline">Submit</span>
            </button>
          </div>
        </div>

        <div className="h-0.5 bg-muted">
          <div className="h-full bg-primary transition-all duration-700 ease-out" style={{ width: `${allProgress.percent}%` }} />
        </div>
      </header>

      {error ? <p className="shrink-0 bg-red-50 px-4 py-2 text-sm text-red-600">{error}</p> : null}
      {result ? <p className="shrink-0 bg-emerald-50 px-4 py-2 text-sm text-emerald-700">Submitted. Score: {result.score}/{result.total}</p> : null}

      <div className="flex-1 overflow-hidden">
        <PanelGroup className="h-full" direction="horizontal">
          <Panel defaultSize={48} minSize={28}>
            <PassagePanel
              book={book}
              isBookmarked={bookmarkedPassages.has(passage.passage)}
              onToggleBookmark={togglePassageBookmark}
              passage={passage}
              testId={test.test}
            />
          </Panel>

          <PanelResizeHandle className="w-1 cursor-col-resize bg-border/50 transition-colors hover:bg-primary/40" />

          <Panel defaultSize={52} minSize={30}>
            <div className="flex h-full flex-col overflow-hidden bg-background">
              <div className="flex shrink-0 items-center justify-between border-b border-border bg-white px-4 py-2">
                <p className="text-xs font-semibold text-foreground">Questions · Passage {passage.passage}</p>
                <span className="text-xs text-muted-foreground">{passageProgress.answered}/{passageProgress.total} done</span>
              </div>

              <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
                {passage.questions.map((section) => (
                  <QuestionRenderer answers={answers} disabled={!!result} key={`${section.range}-${section.type}`} onAnswer={updateAnswer} section={section} />
                ))}
                <div className="h-2" />
              </div>
            </div>
          </Panel>
        </PanelGroup>
      </div>

      <div className={`shrink-0 border-t border-border bg-white transition-all duration-200 ${noteOpen ? 'h-44' : 'h-9'}`}>
        <button
          className="flex h-9 w-full items-center gap-1.5 px-4 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
          onClick={() => setNoteOpen((open) => !open)}
          type="button"
        >
          <StickyNote size={12} />
          Notes
          <ChevronDown className={`ml-auto transition-transform ${noteOpen ? 'rotate-180' : ''}`} size={11} />
        </button>
        {noteOpen ? <NotesPanel book={book} passageId={passage.passage} testId={test.test} /> : null}
      </div>

      {showSubmitSummary ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="mx-4 w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-start justify-between">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10">
                <CheckCircle2 className="text-primary" size={22} />
              </div>
              <button className="flex h-7 w-7 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted" onClick={() => setShowSubmitSummary(false)} type="button">
                <X size={14} />
              </button>
            </div>
            <h2 className="mb-1 text-lg font-bold text-foreground">Submit Test?</h2>
            <p className="mb-3 text-sm text-muted-foreground"><span className="font-semibold text-foreground">{allProgress.answered}</span> of <span className="font-semibold text-foreground">{allProgress.total}</span> questions answered.</p>
            <div className="mb-4 space-y-2">
              {test.passages.map((item) => {
                const numbers = item.questions.flatMap(sectionNumbers)
                const progress = answerProgress(numbers, answers)
                return (
                  <div className="flex items-center justify-between text-xs" key={item.passage}>
                    <span className="text-muted-foreground">Passage {item.passage}</span>
                    <div className="flex items-center gap-2">
                      <div className="h-1.5 w-24 overflow-hidden rounded-full bg-muted">
                        <div className="h-full rounded-full bg-primary" style={{ width: `${progress.percent}%` }} />
                      </div>
                      <span className="w-10 text-right font-medium text-foreground">{progress.answered}/{progress.total}</span>
                    </div>
                  </div>
                )
              })}
            </div>
            <div className="flex gap-2">
              <button className="flex-1 rounded-xl border border-border py-2 text-sm font-medium text-foreground hover:bg-muted/60" onClick={() => setShowSubmitSummary(false)} type="button">Continue</button>
              <button className="flex-1 rounded-xl bg-primary py-2 text-sm font-semibold text-white hover:bg-primary/90 disabled:opacity-50" disabled={isSubmitting} onClick={() => void submit()} type="button">
                {isSubmitting ? 'Submitting...' : 'Confirm Submit'}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      <Modal state={unansweredModal}>
        <Modal.Backdrop isDismissable>
          <Modal.Container>
            <Modal.Dialog>
              <Modal.Header><Modal.Heading>Submit with unanswered questions?</Modal.Heading></Modal.Header>
              <Modal.Body>
                <p className="text-default-600">These questions are unanswered:</p>
                <p className="font-semibold">{unanswered.join(', ')}</p>
              </Modal.Body>
              <Modal.Footer>
                <button className="rounded-xl border border-border px-4 py-2 text-sm" onClick={() => setUnanswered([])} type="button">Keep working</button>
                <button className="rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white" disabled={isSubmitting} onClick={() => void submit()} type="button">
                  {isSubmitting ? 'Submitting...' : 'Submit anyway'}
                </button>
              </Modal.Footer>
            </Modal.Dialog>
          </Modal.Container>
        </Modal.Backdrop>
      </Modal>

      {navOpen ? <div className="fixed inset-0 z-30" onClick={() => setNavOpen(false)} /> : null}
    </div>
  )
}
```

- [ ] **Step 5: Run tests and typecheck**

Run: `pnpm test test/reading-ui.test.ts`

Expected: PASS.

Run: `pnpm typecheck`

Expected: PASS. If HeroUI `Modal` typing fails because child buttons are plain HTML buttons, keep HTML buttons; do not reintroduce old card layout.

- [ ] **Step 6: Commit**

```bash
git add package.json pnpm-lock.yaml modules/reading/components/TestClient.tsx test/reading-ui.test.ts
git commit -m "feat: migrate reading exam shell"
```

---

### Task 4: Migrated Question Cards and Rows

**Files:**
- Modify: `modules/reading/components/questions/QuestionRenderer.tsx`
- Modify: `modules/reading/components/questions/TextQuestion.tsx`
- Modify: `modules/reading/components/questions/ChoiceQuestion.tsx`
- Modify: `modules/reading/components/questions/MatchingQuestion.tsx`
- Modify: `modules/reading/components/questions/StatementQuestion.tsx`
- Test: `test/reading-ui.test.ts`

**Interfaces:**
- Consumes: `BADGE_STYLES`, `badgeColorForType`, `getFallbackNumbers`, `getItemNumber` from Task 1.
- Produces: `QuestionRenderer` that wraps every question section in generated-style card and each question in compact numbered rows.

- [ ] **Step 1: Move numbering imports to helper module**

Replace `modules/reading/components/questions/QuestionRenderer.tsx` with:

```tsx
import type { QuestionSection } from '@/modules/reading/types'

import { BADGE_STYLES, badgeColorForType } from '../exam-ui'
import { ChoiceQuestion } from './ChoiceQuestion'
import { DiagramQuestion } from './DiagramQuestion'
import { MatchingQuestion } from './MatchingQuestion'
import { StatementQuestion } from './StatementQuestion'
import { TextQuestion } from './TextQuestion'

export { getFallbackNumbers, getItemNumber } from '../exam-ui'

export interface QuestionUIProps {
  section: QuestionSection
  answers: Record<number, string>
  onAnswer: (questionNumber: number, value: string) => void
  disabled?: boolean
}

function SectionBody(props: QuestionUIProps) {
  switch (props.section.type) {
    case 'SUMMARY_COMPLETION':
    case 'TABLE_COMPLETION':
    case 'SENTENCE_COMPLETION':
    case 'FLOW_CHART':
    case 'SHORT_ANSWER':
      return <TextQuestion {...props} />
    case 'DIAGRAM_LABEL':
      return <DiagramQuestion {...props} />
    case 'YNTNG':
    case 'TFNG':
      return <StatementQuestion {...props} />
    case 'MULTIPLE_CHOICE':
      return <ChoiceQuestion {...props} />
    case 'MATCHING':
    case 'HEADING_MATCH':
    case 'CLASSIFICATION':
      return <MatchingQuestion {...props} />
    default:
      return <TextQuestion {...props} />
  }
}

export function QuestionRenderer(props: QuestionUIProps) {
  const color = badgeColorForType(props.section.type)
  const style = BADGE_STYLES[color]

  return (
    <section className={`overflow-hidden rounded-xl border shadow-sm ${style.wrapper}`}>
      <div className="border-b border-inherit px-5 py-3.5">
        <div className="mb-1 flex flex-wrap items-center gap-2">
          <span className={`text-xs font-bold uppercase tracking-wider ${style.badge.replace('bg-', 'text-').replace('-100', '-700')}`}>
            Questions {props.section.range}
          </span>
          <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${style.badge}`}>
            {props.section.type.replace(/_/g, ' ')}
          </span>
        </div>
        <p className="text-xs leading-relaxed text-muted-foreground">{props.section.instruction}</p>
        {props.section.word_limit ? <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{props.section.word_limit}</p> : null}
      </div>
      <div className="bg-white px-5">
        <SectionBody {...props} />
      </div>
    </section>
  )
}
```

- [ ] **Step 2: Update TextQuestion compact rows**

Replace imports and component body in `TextQuestion.tsx` with:

```tsx
import { ChevronDown } from 'lucide-react'

import { BADGE_STYLES, badgeColorForType, formatOption, getFallbackNumbers, getItemNumber } from '../exam-ui'
import type { QuestionUIProps } from './QuestionRenderer'

function QNum({ n, color }: { n: number; color: ReturnType<typeof badgeColorForType> }) {
  return <span className={`inline-flex h-[26px] min-w-[26px] shrink-0 items-center justify-center rounded-full text-xs font-bold ${BADGE_STYLES[color].number}`}>{n}</span>
}

export function TextQuestion({ section, answers, onAnswer, disabled }: QuestionUIProps) {
  const fallbackNumbers = getFallbackNumbers(section)
  const hasWordBank = Boolean(section.options?.length)
  const color = badgeColorForType(section.type)
  const numbers = section.items?.length ? section.items.map((_, index) => getItemNumber(section, index)) : fallbackNumbers

  return (
    <div>
      {section.example ? <div className="border-b border-border/40 py-2 text-xs text-muted-foreground">Example: {section.example.text} Answer: {section.example.answer}</div> : null}
      {hasWordBank ? (
        <div className="flex flex-wrap gap-1.5 border-b border-border/40 py-2">
          {section.options?.map((option) => <span className="rounded border border-border bg-white px-2 py-0.5 text-xs font-medium text-foreground" key={formatOption(option)}>{formatOption(option)}</span>)}
        </div>
      ) : null}
      {numbers.map((number, index) => {
        const item = section.items?.[index]
        return (
          <label className="flex items-start gap-3 border-b border-border/40 py-3 last:border-0" key={number}>
            <QNum color={color} n={number} />
            <div className="min-w-0 flex-1 space-y-1.5">
              {item?.text ? <p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground">{item.text}</p> : null}
              {hasWordBank ? (
                <div className="relative max-w-xs">
                  <select
                    className="h-8 w-full cursor-pointer appearance-none rounded-lg border border-border bg-white px-3 pr-8 text-sm transition-all focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25 disabled:opacity-50"
                    disabled={disabled}
                    onChange={(event) => onAnswer(number, event.target.value)}
                    value={answers[number] || ''}
                  >
                    <option value="">Select...</option>
                    {section.options?.map((option) => <option key={formatOption(option)} value={formatOption(option)}>{formatOption(option)}</option>)}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" size={12} />
                </div>
              ) : (
                <input
                  className="h-8 w-full rounded-lg border border-border bg-white px-3 text-sm transition-all placeholder:text-muted-foreground/50 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25 disabled:opacity-50"
                  disabled={disabled}
                  onChange={(event) => onAnswer(number, event.target.value)}
                  placeholder="Type your answer..."
                  type="text"
                  value={answers[number] || ''}
                />
              )}
            </div>
          </label>
        )
      })}
    </div>
  )
}
```

Add this export to `modules/reading/components/exam-ui.ts` because `TextQuestion` uses it:

```ts
export function formatOption(option: string | { id: string; text: string }) {
  return typeof option === 'string' ? option : `${option.id}. ${option.text}`
}

export function optionValue(option: string | { id: string; text: string }) {
  return typeof option === 'string' ? option : option.id
}
```

- [ ] **Step 3: Update ChoiceQuestion compact rows**

Replace `modules/reading/components/questions/ChoiceQuestion.tsx` with:

```tsx
import { BADGE_STYLES, badgeColorForType, getFallbackNumbers, getItemNumber } from '../exam-ui'
import type { QuestionUIProps } from './QuestionRenderer'

const FALLBACK_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H']

function choicesForItem(item: NonNullable<QuestionUIProps['section']['items']>[number]) {
  const entries = Object.entries(item.options || {})

  return entries.length ? entries : FALLBACK_LETTERS.map((letter) => [letter, letter] as const)
}

function QNum({ n, color }: { n: number; color: ReturnType<typeof badgeColorForType> }) {
  return <span className={`inline-flex h-[26px] min-w-[26px] shrink-0 items-center justify-center rounded-full text-xs font-bold ${BADGE_STYLES[color].number}`}>{n}</span>
}

export function ChoiceQuestion({ section, answers, onAnswer, disabled }: QuestionUIProps) {
  const fallbackNumbers = getFallbackNumbers(section)
  const color = badgeColorForType(section.type)

  return (
    <div>
      {section.items?.map((item, index) => {
        const number = getItemNumber(section, index)
        const choices = choicesForItem(item)

        return (
          <div className="border-b border-border/40 py-4 last:border-0" key={number}>
            <div className="mb-3 flex items-start gap-3">
              <QNum color={color} n={number} />
              {item.text ? <p className="flex-1 whitespace-pre-wrap text-sm leading-relaxed text-foreground">{item.text}</p> : null}
            </div>
            <div className="ml-9 space-y-1.5">
              {choices.map(([value, label]) => {
                const selected = answers[number] === value
                return (
                  <button
                    className={`flex w-full items-center gap-3 rounded-lg border px-3 py-2 text-left text-sm transition-all ${selected ? 'border-primary bg-primary/5 text-foreground' : 'border-border bg-white text-foreground hover:border-primary/30 hover:bg-muted/30'}`}
                    disabled={disabled}
                    key={value}
                    onClick={() => onAnswer(number, value)}
                    type="button"
                  >
                    <span className={`flex h-[22px] min-w-[22px] items-center justify-center rounded-full border text-xs font-bold transition-all ${selected ? 'border-primary bg-primary text-white' : 'border-border text-muted-foreground'}`}>{value}</span>
                    <span className="leading-snug">{label}</span>
                  </button>
                )
              })}
            </div>
          </div>
        )
      })}
      {fallbackNumbers.map((number) => (
        <div className="flex items-center gap-3 border-b border-border/40 py-3 last:border-0" key={number}>
          <QNum color={color} n={number} />
          <select className="h-8 rounded-lg border border-border bg-white px-3 text-sm" disabled={disabled} onChange={(event) => onAnswer(number, event.target.value)} value={answers[number] || ''}>
            <option value="">Select</option>
            {FALLBACK_LETTERS.map((letter) => <option key={letter} value={letter}>{letter}</option>)}
          </select>
        </div>
      ))}
    </div>
  )
}
```

- [ ] **Step 4: Update MatchingQuestion compact rows**

Replace imports in `MatchingQuestion.tsx` to use helpers from `../exam-ui`, then replace row classes with generated style:

```tsx
import { ChevronDown } from 'lucide-react'

import { BADGE_STYLES, badgeColorForType, formatOption, getItemNumber, optionValue } from '../exam-ui'
import type { QuestionUIProps } from './QuestionRenderer'
```

In returned item row, use:

```tsx
<label className="flex items-center gap-3 border-b border-border/40 py-2.5 last:border-0" key={number}>
  <span className={`inline-flex h-[26px] min-w-[26px] shrink-0 items-center justify-center rounded-full text-xs font-bold ${BADGE_STYLES[badgeColorForType(section.type)].number}`}>{number}</span>
  <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:items-center">
    {item.text ? <p className="flex-1 whitespace-pre-wrap text-sm leading-relaxed text-foreground">{item.text}</p> : null}
    <div className="relative shrink-0">
      <select className="h-8 min-w-[100px] cursor-pointer appearance-none rounded-lg border border-border bg-white px-3 pr-8 text-sm transition-all focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25 disabled:opacity-50" disabled={disabled} onChange={(event) => onAnswer(number, event.target.value)} value={answers[number] || ''}>
        <option value="">Select</option>
        {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" size={12} />
    </div>
  </div>
</label>
```

- [ ] **Step 5: Update StatementQuestion compact rows**

Replace `StatementQuestion.tsx` with:

```tsx
import { BADGE_STYLES, badgeColorForType } from '../exam-ui'
import type { QuestionUIProps } from './QuestionRenderer'

const LABELS = {
  YNTNG: ['YES', 'NO', 'NOT GIVEN'],
  TFNG: ['TRUE', 'FALSE', 'NOT GIVEN'],
}

const SELECTED = {
  YES: 'border-emerald-400 bg-emerald-500 text-white',
  TRUE: 'border-emerald-400 bg-emerald-500 text-white',
  NO: 'border-red-400 bg-red-500 text-white',
  FALSE: 'border-red-400 bg-red-500 text-white',
  'NOT GIVEN': 'border-amber-400 bg-amber-400 text-white',
}

export function StatementQuestion({ section, answers, onAnswer, disabled }: QuestionUIProps) {
  const labels = section.type === 'TFNG' ? LABELS.TFNG : LABELS.YNTNG
  const color = badgeColorForType(section.type)

  return (
    <div>
      {section.statements?.map((statement) => (
        <div className="flex items-start gap-3 border-b border-border/40 py-3 last:border-0" key={statement.number}>
          <span className={`inline-flex h-[26px] min-w-[26px] shrink-0 items-center justify-center rounded-full text-xs font-bold ${BADGE_STYLES[color].number}`}>{statement.number}</span>
          <div className="min-w-0 flex-1 space-y-2">
            {statement.text ? <p className="text-sm leading-relaxed text-foreground">{statement.text}</p> : null}
            <div className="flex flex-wrap gap-2">
              {labels.map((label) => {
                const selected = answers[statement.number] === label
                return (
                  <button
                    className={`rounded-lg border px-3 py-1 text-xs font-semibold transition-all ${selected ? SELECTED[label as keyof typeof SELECTED] : 'border-border bg-white text-muted-foreground hover:border-muted-foreground/40'}`}
                    disabled={disabled}
                    key={label}
                    onClick={() => onAnswer(statement.number, label)}
                    type="button"
                  >
                    {label}
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}
```

- [ ] **Step 6: Run tests and typecheck**

Run: `pnpm test test/reading-ui.test.ts`

Expected: PASS.

Run: `pnpm typecheck`

Expected: PASS. Fix import paths if TypeScript reports `formatOption` or `optionValue` from old `QuestionRenderer`.

- [ ] **Step 7: Commit**

```bash
git add modules/reading/components/exam-ui.ts modules/reading/components/questions/QuestionRenderer.tsx modules/reading/components/questions/TextQuestion.tsx modules/reading/components/questions/ChoiceQuestion.tsx modules/reading/components/questions/MatchingQuestion.tsx modules/reading/components/questions/StatementQuestion.tsx test/reading-ui.test.ts
git commit -m "feat: migrate reading question UI"
```

---

### Task 5: Diagram Labels and Final Verification

**Files:**
- Modify: `modules/reading/components/questions/DiagramQuestion.tsx`
- Modify: `modules/reading/components/TestClient.tsx` if diagram image path needs passage context
- Test: `test/reading-ui.test.ts`

**Interfaces:**
- Consumes: existing `Passage.diagrams: string[]` and `QuestionSection.source?: string`.
- Produces: `DiagramQuestion` that renders available diagram source above answer inputs and still falls back to text rows.

- [ ] **Step 1: Add diagram source helper test**

Append to `test/reading-ui.test.ts`:

```ts
import { diagramSourceForSection } from '@/modules/reading/components/exam-ui'

describe('diagram source selection', () => {
  it('uses section source before passage diagrams', () => {
    expect(diagramSourceForSection({ source: 'diagram-a.png' }, ['fallback.png'])).toBe('diagram-a.png')
  })

  it('uses first passage diagram when section has no source', () => {
    expect(diagramSourceForSection({}, ['diagram-b.png'])).toBe('diagram-b.png')
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm test test/reading-ui.test.ts`

Expected: FAIL because `diagramSourceForSection` is not exported.

- [ ] **Step 3: Implement diagram helper**

Add to `modules/reading/components/exam-ui.ts`:

```ts
export function diagramSourceForSection(section: Pick<QuestionSection, 'source'>, passageDiagrams: string[]) {
  return section.source || passageDiagrams[0] || ''
}
```

- [ ] **Step 4: Pass passage diagrams to question renderer**

Update `QuestionUIProps` in `QuestionRenderer.tsx`:

```ts
export interface QuestionUIProps {
  section: QuestionSection
  answers: Record<number, string>
  onAnswer: (questionNumber: number, value: string) => void
  disabled?: boolean
  passageDiagrams?: string[]
}
```

Update `TestClient.tsx` renderer call:

```tsx
<QuestionRenderer
  answers={answers}
  disabled={!!result}
  key={`${section.range}-${section.type}`}
  onAnswer={updateAnswer}
  passageDiagrams={passage.diagrams}
  section={section}
/>
```

- [ ] **Step 5: Implement DiagramQuestion image wrapper**

Replace `modules/reading/components/questions/DiagramQuestion.tsx` with:

```tsx
import { diagramSourceForSection } from '../exam-ui'
import { TextQuestion } from './TextQuestion'
import type { QuestionUIProps } from './QuestionRenderer'

export function DiagramQuestion(props: QuestionUIProps) {
  const source = diagramSourceForSection(props.section, props.passageDiagrams || [])

  return (
    <div className="py-3">
      {source ? (
        <div className="mb-3 overflow-hidden rounded-xl border border-border bg-muted/40 p-3">
          <img alt={`Diagram for questions ${props.section.range}`} className="mx-auto max-h-[360px] w-auto max-w-full object-contain" src={source} />
        </div>
      ) : null}
      <TextQuestion {...props} />
    </div>
  )
}
```

- [ ] **Step 6: Run full verification**

Run: `pnpm test`

Expected: all Vitest suites pass.

Run: `pnpm typecheck`

Expected: TypeScript exits 0.

Run: `pnpm build`

Expected: Next.js build exits 0.

- [ ] **Step 7: Manual UI check**

Run: `pnpm dev`

Open: `http://localhost:3000/tests/Cambridge-IELTS-1/Practice%20Test%201`

Expected visible behavior:
- Header is compact and fixed inside exam shell.
- Passage tabs show per-passage answer counts.
- Timer counts down and turns red under 5 minutes.
- Passage pane and question pane are side-by-side on desktop with draggable divider.
- Passage text renders as separate paragraphs.
- Question cards use colored badges and compact numbered rows.
- Notes tray expands from bottom.
- Submit flow warns for unanswered questions and can submit anyway.
- `Redesign IELTS Reading App/` files remain unchanged.

- [ ] **Step 8: Check generated folder untouched**

Run: `git status --short "Redesign IELTS Reading App"`

Expected: only pre-existing untracked/generated-folder status is shown; no modified tracked files under `Redesign IELTS Reading App/`.

- [ ] **Step 9: Commit**

```bash
git add modules/reading/components/exam-ui.ts modules/reading/components/questions/DiagramQuestion.tsx modules/reading/components/questions/QuestionRenderer.tsx modules/reading/components/TestClient.tsx test/reading-ui.test.ts
git commit -m "feat: support reading diagram questions"
```

---

## Self-Review Notes

- Spec coverage: plan covers theme tokens, full-height layout, passage rendering, question types, notes tray, submit modal, diagram handling, tests, typecheck, build, and generated-folder read-only constraint.
- Placeholder scan: no open implementation placeholders are present; every task lists files, interfaces, code, commands, and expected results.
- Type consistency: helpers introduced in Task 1 are reused with identical names in later tasks; `QuestionUIProps.passageDiagrams?: string[]` is introduced before `DiagramQuestion` consumes it.
