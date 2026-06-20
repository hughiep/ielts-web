'use client'

import { Modal, useOverlayState } from '@heroui/react'
import {
  BarChart2,
  BookOpen,
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  ChevronDown,
  Clock,
  History,
  LayoutDashboard,
  Send,
  StickyNote,
  User,
  X,
} from 'lucide-react'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { Panel, PanelGroup, PanelResizeHandle } from 'react-resizable-panels'

import type { QuestionSection, ReadingTest } from '@/modules/reading/types'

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
  const [showSubmitSummary, setShowSubmitSummary] = useState(false)
  const [bookmarkedPassages, setBookmarkedPassages] = useState<Set<number>>(new Set())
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
  const previousPassage = test.passages[activePassage - 1]
  const nextPassage = test.passages[activePassage + 1]
  const timerLow = seconds < 300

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
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-background text-foreground">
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
                    { href: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
                    { href: '/history', icon: History, label: 'History' },
                    { href: '/insights', icon: BarChart2, label: 'Insights' },
                    { href: '/bookmarks', icon: Bookmark, label: 'Bookmarks' },
                  ].map(({ href, icon: Icon, label }) => (
                    <Link
                      className="flex w-full items-center gap-2.5 px-3 py-2 text-sm text-foreground transition-colors hover:bg-muted/60"
                      key={label}
                      onClick={() => setNavOpen(false)}
                      href={href}
                    >
                      <Icon className="text-muted-foreground" size={14} />
                      {label}
                    </Link>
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
              answeredCount={passageProgress.answered}
              nextLabel={nextPassage ? `Passage ${nextPassage.passage}` : undefined}
              onNext={nextPassage ? () => setActivePassage(activePassage + 1) : undefined}
              onPrevious={previousPassage ? () => setActivePassage(activePassage - 1) : undefined}
              onToggleBookmark={togglePassageBookmark}
              passage={passage}
              previousLabel={previousPassage ? `Passage ${previousPassage.passage}` : undefined}
              testId={test.test}
              totalCount={passageProgress.total}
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
            <p className="mb-3 text-sm text-muted-foreground">
              <span className="font-semibold text-foreground">{allProgress.answered}</span> of <span className="font-semibold text-foreground">{allProgress.total}</span> questions answered.
            </p>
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

            {allProgress.answered < allProgress.total ? (
              <p className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-700">
                {allProgress.total - allProgress.answered} questions unanswered. You can still go back.
              </p>
            ) : null}

            <div className="flex gap-2">
              <button className="flex-1 rounded-xl border border-border py-2 text-sm font-medium text-foreground hover:bg-muted/60" onClick={() => setShowSubmitSummary(false)} type="button">
                Continue
              </button>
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
              <Modal.Header>
                <Modal.Heading>Submit with unanswered questions?</Modal.Heading>
              </Modal.Header>
              <Modal.Body>
                <p className="text-default-600">These questions are unanswered:</p>
                <p className="font-semibold">{unanswered.join(', ')}</p>
              </Modal.Body>
              <Modal.Footer>
                <button className="rounded-xl border border-border px-4 py-2 text-sm" onClick={() => setUnanswered([])} type="button">
                  Keep working
                </button>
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
