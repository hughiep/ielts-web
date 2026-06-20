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

export function formatOption(option: string | { id: string; text: string }) {
  return typeof option === 'string' ? option : `${option.id}. ${option.text}`
}

export function optionValue(option: string | { id: string; text: string }) {
  return typeof option === 'string' ? option : option.id
}

export function diagramSourceForSection(section: Pick<QuestionSection, 'source'>, passageDiagrams: string[]) {
  return section.source || passageDiagrams[0] || ''
}
