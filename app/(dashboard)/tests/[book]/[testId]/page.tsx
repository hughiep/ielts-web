import { getTestData } from '@/modules/reading/data'
import { TestClient } from '@/modules/reading/components/TestClient'

export default async function ReadingTestPage({
  params,
}: {
  params: Promise<{ book: string; testId: string }>
}) {
  const { book: rawBook, testId: rawTestId } = await params
  const book = decodeURIComponent(rawBook)
  const testId = decodeURIComponent(rawTestId)
  const test = getTestData(book, testId)

  return <TestClient book={book} test={test} />
}
