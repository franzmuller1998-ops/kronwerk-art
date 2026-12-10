import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import FlowBackdrop from '@/components/FlowBackdrop'
import WorkCard from '@/components/WorkCard'
import Footer from '@/components/Footer'
import BackLink from '@/components/BackLink'
import { getArtist, worksByUser } from '@/lib/works'

type Props = { params: Promise<{ handle: string }> }
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const a = getArtist((await params).handle)
  return a ? { title: a.name } : {}
}

export default async function Artist({ params }: Props) {
  const a = getArtist((await params).handle)
  if (!a) notFound()
  const works = worksByUser(a.id)
  return (
    <div className="relative">
      <FlowBackdrop speed={0.18} intensity={0.8} vignette={1.0} />
      <main className="relative z-10 min-h-[100svh] px-6 pb-24 pt-32 md:px-10">
        <BackLink fallback="/works" className="mb-8" />
        <p className="text-xs uppercase tracking-[.2em] text-white/60">Художник</p>
        <h1 className="font-display mt-3 text-5xl tracking-tight md:text-7xl">{a.name}</h1>
        <p className="mt-3 text-sm text-white/60">@{a.handle} · {works.length} работ</p>
        {a.bio && <p className="mt-6 max-w-xl text-sm leading-relaxed text-white/80">{a.bio}</p>}
        {works.length
          ? <ul className="mt-12 grid grid-cols-2 gap-4 md:grid-cols-3 md:gap-5 lg:grid-cols-4">{works.map((w) => <WorkCard key={w.id} w={w} />)}</ul>
          : <p className="mt-12 text-white/70">Пока нет опубликованных работ.</p>}
      </main>
      <Footer />
    </div>
  )
}
