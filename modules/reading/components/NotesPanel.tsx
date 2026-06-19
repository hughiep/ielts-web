'use client'

import { Button, Card, CardContent, CardHeader } from '@heroui/react'
import { useEffect, useState } from 'react'

interface NoteRecord {
  id: string
  passageId: number
  questionNumber: number | null
  text: string
  updatedAt: string
}

interface NotesPanelProps {
  book: string
  testId: string
  passageId: number
  questionNumber?: number
}

export function NotesPanel({ book, testId, passageId, questionNumber }: NotesPanelProps) {
  const [notes, setNotes] = useState<NoteRecord[]>([])
  const [text, setText] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    let cancelled = false

    async function load() {
      const params = new URLSearchParams({ book, testId, passageId: String(passageId) })
      const response = await fetch(`/api/notes?${params}`)
      if (!response.ok) return
      const data = (await response.json()) as NoteRecord[]
      const scopedNotes = questionNumber === undefined
        ? data.filter((note) => note.questionNumber === null)
        : data.filter((note) => note.questionNumber === questionNumber)
      if (!cancelled) setNotes(scopedNotes)
    }

    void load()

    return () => {
      cancelled = true
    }
  }, [book, testId, passageId, questionNumber])

  async function save() {
    if (!text.trim()) return

    setIsSaving(true)
    try {
      const response = await fetch('/api/notes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          book,
          testId,
          passageId,
          questionNumber: questionNumber ?? null,
          text,
        }),
      })

      if (!response.ok) return
      const note = (await response.json()) as NoteRecord
      setNotes((current) => [note, ...current])
      setText('')
    } finally {
      setIsSaving(false)
    }
  }

  async function remove(id: string) {
    const response = await fetch(`/api/notes/${id}`, { method: 'DELETE' })
    if (response.ok) setNotes((current) => current.filter((note) => note.id !== id))
  }

  return (
    <Card>
      <CardHeader className="flex-col items-start gap-1">
        <p className="text-sm font-semibold">Notes</p>
        <p className="text-xs text-default-500">
          {questionNumber === undefined ? `Passage ${passageId}` : `Question ${questionNumber}`}
        </p>
      </CardHeader>
      <CardContent className="space-y-3">
        <textarea
          className="min-h-24 w-full rounded-xl border border-default-200 bg-content1 p-3 text-sm outline-none focus:border-primary"
          onChange={(event) => setText(event.target.value)}
          placeholder="Add a private note..."
          value={text}
        />
        <Button isDisabled={isSaving || !text.trim()} onPress={save} size="sm" variant="primary">
          {isSaving ? 'Saving...' : 'Save note'}
        </Button>

        <div className="space-y-2">
          {notes.map((note) => (
            <div className="rounded-xl bg-default-50 p-3 text-sm" key={note.id}>
              <p className="whitespace-pre-wrap text-default-700">{note.text}</p>
              <div className="mt-2 flex items-center justify-between gap-2 text-xs text-default-500">
                <span>{new Date(note.updatedAt).toLocaleString()}</span>
                <Button onPress={() => void remove(note.id)} size="sm" variant="ghost">Delete</Button>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
