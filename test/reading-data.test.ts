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
})
