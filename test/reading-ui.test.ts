import { describe, expect, it } from 'vitest'

import {
  answerProgress,
  badgeColorForType,
  diagramSourceForSection,
  formatCountdown,
  passageParagraphs,
  questionNumbersForSection,
} from '../modules/reading/components/exam-ui'
import type { QuestionSection } from '../modules/reading/types'
import { normalizePassageText } from '../modules/reading/data'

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

  it('returns zero progress for empty question lists', () => {
    expect(answerProgress([], {})).toEqual({ answered: 0, total: 0, percent: 0 })
  })

  it('maps question types to generated-ui badge colors', () => {
    expect(badgeColorForType('SUMMARY_COMPLETION')).toBe('blue')
    expect(badgeColorForType('MATCHING')).toBe('amber')
    expect(badgeColorForType('TFNG')).toBe('green')
    expect(badgeColorForType('MULTIPLE_CHOICE')).toBe('purple')
  })

  it('preserves blank lines between passage paragraphs', () => {
    const raw = 'Title\n\nFirst   paragraph with\nwrapped text.\n\nSecond paragraph.'

    expect(normalizePassageText(raw)).toBe('Title\n\nFirst paragraph with wrapped text.\n\nSecond paragraph.')
  })

  it('uses section diagram source before passage fallback', () => {
    expect(diagramSourceForSection({ source: 'diagram-a.png' }, ['fallback.png'])).toBe('diagram-a.png')
  })

  it('uses first passage diagram when section has no source', () => {
    expect(diagramSourceForSection({}, ['diagram-b.png'])).toBe('diagram-b.png')
  })
})
