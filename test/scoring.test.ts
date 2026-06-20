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

  it('accepts alternative answer-key forms', async () => {
    const { scoreAnswers } = await import('../modules/reading/scoring')
    const alternativeTest: ReadingTest = {
      ...testData,
      passages: [
        {
          ...testData.passages[0],
          questions: [
            {
              range: '1-2',
              type: 'SENTENCE_COMPLETION',
              instruction: 'Complete the sentences.',
              items: [
                { number: 1, text: 'A', answer: 'locality // distribution' },
                { number: 2, text: 'B', answer: 'will / may / could become extinct' },
              ],
            },
          ],
        },
      ],
    }

    const result = scoreAnswers(alternativeTest, { '1': 'Distribution', '2': 'may become extinct' })

    expect(result.score).toBe(2)
  })
})
