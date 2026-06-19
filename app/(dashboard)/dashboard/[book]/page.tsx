import { Button, Card, CardContent, CardHeader } from '@heroui/react'
import Link from 'next/link'

import { getTests } from '@/modules/reading/data'

export default async function BookTestsPage({ params }: { params: Promise<{ book: string }> }) {
  const { book: rawBook } = await params
  const book = decodeURIComponent(rawBook)
  const tests = getTests(book)

  return (
    <div className="space-y-6">
      <div>
        <Link href="/dashboard">
          <Button size="sm" variant="ghost">Back to books</Button>
        </Link>
        <h1 className="mt-3 text-3xl font-semibold">{book}</h1>
        <p className="mt-2 text-default-500">Choose a Reading test. Each attempt uses a 60 minute timer.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {tests.map((test) => (
          <Card key={test.id}>
            <CardHeader className="flex-col items-start gap-1">
              <h2 className="text-lg font-semibold">{test.title}</h2>
              <p className="text-sm text-default-500">Three passages, full IELTS Reading format.</p>
            </CardHeader>
            <CardContent>
              <Link href={`/tests/${encodeURIComponent(book)}/${encodeURIComponent(test.id)}`}>
                <Button variant="primary">Start test</Button>
              </Link>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
