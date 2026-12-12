import Link from 'next/link'
import type { Metadata } from 'next'
import FlowBackdrop from '@/components/FlowBackdrop'
import InviteForm from '@/components/InviteForm'
import Footer from '@/components/Footer'
import { findInvite } from '@/lib/invites'

export const dynamic = 'force-dynamic'
// Ссылка секретная: в поисковую выдачу не попадает.
export const metadata: Metadata = { title: 'Приглашение', robots: { index: false, follow: false } }

export default async function Invite({ params }: { params: Promise<{ token: string }> }) {
  const token = (await params).token
  const inv = findInvite(token)
  return (
    <div className="relative">
      <FlowBackdrop speed={0.2} intensity={0.9} vignette={1.0} />
      <main className="relative z-10 min-h-[100svh] px-6 pb-24 pt-32 md:flex md:flex-col md:items-center md:px-10">
        {inv ? (
          <>
            <h1 className="font-display text-5xl tracking-tight md:text-center md:text-7xl">Добро пожаловать</h1>
            <p className="mt-6 max-w-xl text-white/70 md:text-center">Для вас создан профиль художника <span className="text-white">{inv.name}</span> (@{inv.handle}). Задайте пароль, чтобы войти в кабинет и публиковать работы.</p>
            <div className="mt-12 w-full max-w-xl"><InviteForm token={token} /></div>
          </>
        ) : (
          <>
            <h1 className="font-display text-5xl tracking-tight md:text-center md:text-7xl">Ссылка не работает</h1>
            <p className="mt-6 max-w-xl text-white/70 md:text-center">Она уже использована, устарела или недействительна. Попросите администратора прислать новую. Если у вас уже есть пароль, <Link href="/login" className="ul text-white">войдите</Link>.</p>
          </>
        )}
      </main>
      <Footer />
    </div>
  )
}
