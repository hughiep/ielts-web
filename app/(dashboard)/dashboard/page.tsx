import { Card, CardContent, CardHeader } from '@heroui/react'
import Link from 'next/link'

import { getBooks } from '@/modules/reading/data'

export default function DashboardPage() {
  const books = getBooks()

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-medium uppercase tracking-wide text-primary">Reading library</p>
        <h1 className="text-3xl font-semibold">Choose a book</h1>
        <p className="mt-2 max-w-2xl text-default-500">
          Select a Cambridge IELTS book to start a full Reading practice test.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {books.map((book) => (
          <Link href={`/dashboard/${encodeURIComponent(book.id)}`} key={book.id}>
            <Card className="h-full transition hover:-translate-y-0.5 hover:shadow-md">
              <CardHeader className="flex-col items-start gap-1">
                <h2 className="text-lg font-semibold capitalize">{book.title}</h2>
                <p className="text-sm text-default-500">Book ID: {book.id}</p>
              </CardHeader>
              <CardContent className="text-sm text-default-600">View available Reading tests.</CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  )
}
