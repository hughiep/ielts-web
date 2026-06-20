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

  it('normalizes noisy extracted instructions and missing statements', async () => {
    process.env.READING_DATA_DIR = '../reading/data'
    const { getTestData } = await import('../modules/reading/data')

    const test = getTestData('Cambridge-IELTS-1', 'Practice Test 1')
    const yesNoSection = test.passages[1].questions[0]
    const summarySection = test.passages[0].questions[0]

    expect(summarySection.instruction).not.toContain('EARLY FIRE-LIGHTING METHODS')
    expect(yesNoSection.instruction).not.toContain('London Zoo’s advertisements are dishonest.')
    expect(yesNoSection.statements?.find((statement) => statement.number === 20)?.text).toBe(
      'No-one knew how the animals were being treated at Robin Hill Adventure Park.',
    )
  })
})
