import { Card, CardContent, CardHeader, Chip } from '@heroui/react'

import type { AttemptRecord } from '@/modules/attempts/types'
import type { QuestionSection, ReadingTest, ScoreDetail } from '@/modules/reading/types'

import { BookmarkButton } from './BookmarkButton'
import { NotesPanel } from './NotesPanel'
import { getFallbackNumbers, getItemNumber } from './questions/QuestionRenderer'

function sectionNumbers(section: QuestionSection) {
  const itemNumbers = (section.items || []).map((_, index) => getItemNumber(section, index))
  const statementNumbers = (section.statements || []).map((item) => item.number)

  return [...itemNumbers, ...statementNumbers, ...getFallbackNumbers(section)]
}

function questionText(section: QuestionSection, number: number) {
  const item = section.items?.find((candidate, index) => getItemNumber(section, index) === number)
  if (item?.text) return item.text

  const statement = section.statements?.find((candidate) => candidate.number === number)
  if (statement?.text) return statement.text

  return section.instruction
}

function resultColor(detail: ScoreDetail | undefined) {
  if (!detail) return 'default'
  return detail.correct ? 'success' : 'danger'
}

export function AttemptReview({ attempt, test }: { attempt: AttemptRecord; test: ReadingTest }) {
  const details = attempt.details || {}

  if (!attempt.completedAt || !attempt.details) {
    return (
      <Card>
        <CardContent className="py-8 text-default-500">
          This attempt has not been submitted yet, so answer review is not available.
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      {test.passages.map((passage) => (
        <Card key={passage.passage}>
          <CardHeader className="flex-col items-start gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="text-sm font-medium uppercase tracking-wide text-primary">Passage {passage.passage}</p>
              <h2 className="text-xl font-semibold">{passage.title}</h2>
            </div>
            <BookmarkButton book={attempt.book} passageId={passage.passage} questionNumber={null} testId={attempt.testId} />
          </CardHeader>
          <CardContent className="space-y-5">
            <NotesPanel book={attempt.book} passageId={passage.passage} testId={attempt.testId} />

            {passage.questions.map((section) => (
              <div className="space-y-3" key={`${section.range}-${section.type}`}>
                <div className="flex flex-wrap items-center gap-2">
                  <Chip variant="soft">Questions {section.range}</Chip>
                  <Chip color="accent" variant="soft">{section.type.replace(/_/g, ' ')}</Chip>
                </div>

                <div className="space-y-2">
                  {sectionNumbers(section).map((number) => {
                    const detail = details[String(number)]

                    return (
                      <div className="rounded-2xl border border-default-200 p-4" key={number}>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h3 className="font-semibold">Question {number}</h3>
                          <div className="flex flex-wrap items-center gap-2">
                            <BookmarkButton book={attempt.book} passageId={passage.passage} questionNumber={number} testId={attempt.testId} />
                            <Chip color={resultColor(detail)} variant="soft">
                              {detail?.correct ? 'Correct' : 'Wrong'}
                            </Chip>
                          </div>
                        </div>
                        <p className="mt-2 whitespace-pre-wrap text-sm text-default-600">{questionText(section, number)}</p>
                        <div className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
                          <p><span className="font-medium text-foreground">Your answer:</span> {detail?.userAnswer || 'No answer'}</p>
                          <p><span className="font-medium text-foreground">Correct answer:</span> {detail?.correctAnswer || 'Unavailable'}</p>
                        </div>
                        <div className="mt-4">
                          <NotesPanel book={attempt.book} passageId={passage.passage} questionNumber={number} testId={attempt.testId} />
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
