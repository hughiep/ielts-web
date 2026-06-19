import Link from 'next/link'

import { requireCurrentUser } from '@/modules/auth/current-user'

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await requireCurrentUser()

  const links = [
    { href: '/dashboard', label: 'Dashboard' },
    { href: '/history', label: 'History' },
    { href: '/insights', label: 'Insights' },
    { href: '/bookmarks', label: 'Bookmarks' },
  ]

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-default-200 bg-content1/80 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <Link className="text-xl font-semibold" href="/dashboard">
              IELTS Reading
            </Link>
            <p className="text-sm text-default-500">Signed in as {user.email}</p>
          </div>
          <nav className="flex flex-wrap gap-3 text-sm font-medium text-default-600">
            {links.map((link) => (
              <Link className="rounded-full px-3 py-2 hover:bg-default-100" href={link.href} key={link.href}>
                {link.label}
              </Link>
            ))}
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-6 py-8">{children}</main>
    </div>
  )
}
