import Link from 'next/link'
import type { Metadata } from 'next'
import { logout } from '@/app/actions'
import AdminNav from '@/components/admin/AdminNav'
import { requireAdmin } from '@/lib/admin'

export const metadata: Metadata = { title: 'Админ-панель', robots: { index: false, follow: false } }

// Dark Gallery: тёмный фон, сдержанная типографика, тонкие разделители. Без фоновых анимаций публичного сайта.
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin()
  return (
    <div className="relative z-10 min-h-[100svh] bg-[#050608] px-6 pb-24 pt-24 md:px-10">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
        <p className="text-xs uppercase tracking-[.2em] text-white/60">Админ-панель · @{admin.handle}</p>
        <div className="flex items-center gap-6 text-xs tracking-[.2em] text-white/60">
          <Link href="/" className="ul hover:text-white">НА САЙТ</Link>
          <form action={logout}><button className="ul hover:text-white">ВЫЙТИ</button></form>
        </div>
      </header>
      <AdminNav />
      <main className="pt-6">{children}</main>
    </div>
  )
}
