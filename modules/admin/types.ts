import type { ReadingBook } from '@/modules/reading/types'

export type ModuleType = 'reading' | 'listening'
export type DraftStatus = 'draft' | 'ready' | 'published'
export type ValidationResult = 'pass' | 'warning' | 'error'
export type SourceType = 'pdf' | 'ocr_json' | 'manual_import'

export interface DraftBookRecord {
  id: string
  moduleType: ModuleType
  bookKey: string
  dataJson: ReadingBook
  status: DraftStatus
  currentValidationId: string | null
  updatedAt: string
  updatedBy: string
}

export interface DraftBookListItem {
  id: string
  moduleType: ModuleType
  bookKey: string
  status: DraftStatus
  currentValidationId: string | null
  updatedAt: string
  updatedBy: string
}