export type QuestionType =
  | 'SUMMARY_COMPLETION'
  | 'TABLE_COMPLETION'
  | 'SENTENCE_COMPLETION'
  | 'FLOW_CHART'
  | 'MULTIPLE_CHOICE'
  | 'MATCHING'
  | 'HEADING_MATCH'
  | 'YNTNG'
  | 'TFNG'
  | 'DIAGRAM_LABEL'
  | 'CLASSIFICATION'
  | 'SHORT_ANSWER'

export interface QuestionItem {
  number?: number
  text?: string
  answer: string
  options?: Record<string, string>
}

export interface StatementItem {
  number: number
  text: string
  answer: string
}

export interface HeadingItem {
  id: string
  text: string
}

export interface QuestionSection {
  range: string
  type: QuestionType
  instruction: string
  word_limit?: string
  source?: string
  items?: QuestionItem[]
  statements?: StatementItem[]
  options?: Array<string | { id: string; text: string }>
  headings?: HeadingItem[]
  example?: { text: string; answer: string }
  answers?: Record<string, string>
}

export interface Passage {
  passage: number
  title: string
  pages: number[]
  text: string
  questions: QuestionSection[]
  diagrams: string[]
}

export interface ReadingTest {
  test: string
  passages: Passage[]
}

export interface ReadingBook {
  book: string
  tests: ReadingTest[]
  images: Record<string, string[]>
}

export interface BookSummary {
  id: string
  title: string
}

export interface TestSummary {
  id: string
  title: string
}

export interface ScoreDetail {
  correct: boolean
  userAnswer: string
  correctAnswer: string
}

export interface ScoreResult {
  score: number
  total: number
  details: Record<string, ScoreDetail>
}
