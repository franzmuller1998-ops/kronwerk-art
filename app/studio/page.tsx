import Link from 'next/link'
import { redirect } from 'next/navigation'
import type { Metadata } from 'next'
import FlowBackdrop from '@/components/FlowBackdrop'
import StudioWorkRow from '@/components/StudioWorkRow'
import Footer from '@/components/Footer'
import { logout } from '@/app/actions'
import { currentUser } from '@/lib/auth'
import { worksByUser } from '@/lib/works'

export const metadata: Metadata = { title: 'Кабинет' }

export default async function Studio() {
  const user = await currentUser()
  if (!user) redirect('/login?next=/studio')
  const works = worksByUser(user.id, true)
  return (
    <div className="relative">
      <FlowBackdrop speed={0.15} intensity={0.7} vignette={1.0} />
      <main className="relative z-10 min-h-[100svh] px-6 pb-24 pt-32 md:px-10">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <h1 className="font-display text-5xl tracking-tight md:text-7xl">Кабинет</h1>
            <p className="mt-3 text-sm text-white/70">{user.name} · <Link href={`/artists/${user.handle}`} className="ul">публичный профиль</Link> · контакт для покупателей: {user.contact}{user.role === 'admin' && <> · <Link href="/admin" className="ul">админ-панель</Link></>}</p>
          </div>
          <Link href="/studio/new" className="rounded-full border border-white/70 px-7 py-2.5 text-sm transition-colors hover:border-white hover:bg-white hover:text-[#050608]">Опубликовать</Link>
        </div>
        <section className="mt-12 rounded-2xl border border-white/10 bg-[#050608]/60 px-5 backdrop-blur-sm md:px-8">
          {works.length ? <ul>{works.map((w) => <StudioWorkRow key={w.id} w={w} />)}</ul> : <p className="py-10 text-white/70">У вас пока нет работ. <Link href="/studio/new" className="ul text-white">Опубликуйте первую</Link>.</p>}
        </section>
        <form action={logout} className="mt-10"><button className="ul text-xs tracking-[.2em] text-white/60 hover:text-white">ВЫЙТИ</button></form>
      </main>
      <Footer />
    </div>
  )
}
