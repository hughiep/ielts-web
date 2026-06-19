'use client'

import {
  Button,
  Card,
  CardContent,
  CardHeader,
  Chip,
  Input,
  Modal,
  useOverlayState,
} from '@heroui/react'
import { useEffect, useState } from 'react'

import type { QuestionSection, ReadingTest } from '@/modules/reading/types'

import { PassagePanel } from './PassagePanel'

const TIME_LIMIT_SECONDS = 60 * 60

interface SubmitResult {
  id: string
  score: number
  total: number
}

function sectionNumbers(section: QuestionSection) {
  return [...(section.items || []), ...(section.statements || [])].map((item) => item.number)
}

function optionText(option: string | { id: string; text: string }) {
  return typeof option === 'string' ? option : `${option.id}. ${option.text}`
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
  const unansweredModal = useOverlayState({
    isOpen: unanswered.length > 0,
    onOpenChange: (open) => {
      if (!open) setUnanswered([])
    },
  })

  const passage = test.passages[activePassage]
  const allQuestionNumbers = test.passages.flatMap((item) => item.questions.flatMap(sectionNumbers))
  const answeredCount = allQuestionNumbers.filter((number) => answers[number]?.trim()).length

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

  function updateAnswer(number: number, value: string) {
    setAnswers((current) => ({ ...current, [number]: value }))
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

    void submit()
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 rounded-3xl bg-content1 p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-medium uppercase tracking-wide text-primary">{book}</p>
          <h1 className="text-3xl font-semibold">{test.test}</h1>
          <p className="text-sm text-default-500">{answeredCount} of {allQuestionNumbers.length} answered</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {test.passages.map((item, index) => (
            <Button key={item.passage} onPress={() => setActivePassage(index)} variant={index === activePassage ? 'primary' : 'secondary'}>
              Passage {item.passage}
            </Button>
          ))}
          <Button isDisabled={isStarting || isSubmitting || !!result} onPress={requestSubmit} variant="primary">
            {isSubmitting ? 'Submitting...' : 'Submit test'}
          </Button>
        </div>
      </div>

      {error ? <p className="rounded-2xl bg-danger-50 p-4 text-danger">{error}</p> : null}
      {result ? (
        <p className="rounded-2xl bg-success-50 p-4 text-success">
          Submitted. Score: {result.score}/{result.total}
        </p>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(360px,0.85fr)]">
        <PassagePanel passage={passage} />

        <div className="space-y-4">
          {passage.questions.map((section) => (
            <Card key={`${section.range}-${section.type}`}>
              <CardHeader className="flex-col items-start gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Chip variant="soft">Questions {section.range}</Chip>
                  <Chip color="accent" variant="soft">{section.type.replace(/_/g, ' ')}</Chip>
                </div>
                <p className="text-sm text-default-600">{section.instruction}</p>
                {section.word_limit ? <p className="text-xs font-medium text-default-500">{section.word_limit}</p> : null}
              </CardHeader>
              <CardContent className="space-y-4">
                {section.example ? (
                  <div className="rounded-xl bg-default-50 p-3 text-sm text-default-600">
                    Example: {section.example.text} Answer: {section.example.answer}
                  </div>
                ) : null}
                {section.options?.length ? (
                  <div className="flex flex-wrap gap-2">
                    {section.options.map((option) => (
                      <Chip key={optionText(option)} variant="secondary">{optionText(option)}</Chip>
                    ))}
                  </div>
                ) : null}
                {[...(section.items || []), ...(section.statements || [])].map((item) => (
                  <label className="block space-y-2" key={item.number}>
                    <span className="text-sm font-medium">Question {item.number}</span>
                    {item.text ? <span className="block text-sm text-default-500">{item.text}</span> : null}
                    <Input
                      disabled={!!result}
                      onChange={(event) => updateAnswer(item.number, event.target.value)}
                      value={answers[item.number] || ''}
                      variant="primary"
                    />
                  </label>
                ))}
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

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
                <Button variant="ghost" onPress={() => setUnanswered([])}>
                  Keep working
                </Button>
                <Button isDisabled={isSubmitting} onPress={submit} variant="primary">
                  {isSubmitting ? 'Submitting...' : 'Submit anyway'}
                </Button>
              </Modal.Footer>
            </Modal.Dialog>
          </Modal.Container>
        </Modal.Backdrop>
      </Modal>
    </div>
  )
}
