import { Button, Card, CardContent, CardHeader } from '@heroui/react'

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-6">
      <Card className="w-full max-w-md">
        <CardHeader className="flex flex-col items-start gap-1">
          <h1 className="text-2xl font-semibold">IELTS Practice</h1>
          <p className="text-sm text-default-500">Sign in to track your Reading progress.</p>
        </CardHeader>
        <CardContent>
          <form action="/api/auth/google" method="GET">
            <Button className="w-full" type="submit">
              Continue with Google
            </Button>
          </form>
        </CardContent>
      </Card>
    </main>
  )
}
