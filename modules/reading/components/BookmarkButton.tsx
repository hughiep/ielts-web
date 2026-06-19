'use client'

import { Button } from '@heroui/react'
import { useEffect, useState } from 'react'

interface BookmarkRecord {
  book: string
  testId: string
  passageId: number | null
  questionNumber: number | null
}

interface BookmarkButtonProps {
  book: string
  testId: string
  passageId: number | null
  questionNumber: number | null
}

function matchesBookmark(bookmark: BookmarkRecord, props: BookmarkButtonProps) {
  return (
    bookmark.book === props.book &&
    bookmark.testId === props.testId &&
    bookmark.passageId === props.passageId &&
    bookmark.questionNumber === props.questionNumber
  )
}

export function BookmarkButton(props: BookmarkButtonProps) {
  const [isBookmarked, setIsBookmarked] = useState(false)
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    let cancelled = false

    async function load() {
      const response = await fetch('/api/bookmarks')
      if (!response.ok) return
      const bookmarks = (await response.json()) as BookmarkRecord[]
      if (!cancelled) setIsBookmarked(bookmarks.some((bookmark) => matchesBookmark(bookmark, props)))
    }

    void load()

    return () => {
      cancelled = true
    }
  }, [props.book, props.testId, props.passageId, props.questionNumber])

  async function toggle() {
    setIsLoading(true)

    try {
      const response = await fetch('/api/bookmarks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(props),
      })

      if (!response.ok) return
      const data = (await response.json()) as { bookmark: BookmarkRecord | null }
      setIsBookmarked(Boolean(data.bookmark))
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Button isDisabled={isLoading} onPress={toggle} size="sm" variant={isBookmarked ? 'primary' : 'ghost'}>
      {isBookmarked ? 'Bookmarked' : 'Bookmark'}
    </Button>
  )
}
