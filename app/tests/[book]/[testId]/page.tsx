import { requireCurrentUser } from '@/modules/auth/current-user'
import { TestClient } from '@/modules/reading/components/TestClient'
import { getTestData } from '@/modules/reading/data'

export default async function ReadingTestPage({
  params,
}: {
  params: Promise<{ book: string; testId: string }>
}) {
  await requireCurrentUser()

  const { book: rawBook, testId: rawTestId } = await params
  const book = decodeURIComponent(rawBook)
  const testId = decodeURIComponent(rawTestId)
  const test = getTestData(book, testId)

  return <TestClient book={book} test={test} />
}
