import Link from 'next/link'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import FlowBackdrop from '@/components/FlowBackdrop'
import { SaleBadge } from '@/components/WorkCard'
import LikeButton from '@/components/LikeButton'
import ViewTracker from '@/components/ViewTracker'
import ContactReveal from '@/components/ContactReveal'
import Footer from '@/components/Footer'
import BackLink from '@/components/BackLink'
import { currentUser } from '@/lib/auth'
import { compact, rub, STATUS, tint } from '@/lib/format'
import { getContact, getWork, hasLiked } from '@/lib/works'

type Props = { params: Promise<{ id: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const w = getWork(Number((await params).id))
  if (!w || w.publication === 'hidden' || w.author_banned_at) return {}
  return { title: `${w.title}: ${w.author_name}`, description: w.description.slice(0, 160) || `Работа художника ${w.author_name} на KRONWERK Art`, openGraph: { images: w.image ? [`/uploads/${w.image}.webp`] : [] } }
}

export default async function WorkPage({ params }: Props) {
  const w = getWork(Number((await params).id))
  if (!w) notFound()
  const user = await currentUser()
  // скрытую работу и работу заблокированного автора видят только администратор (скрытую ещё и автор)
  const hidden = w.publication === 'hidden', blocked = !!w.author_banned_at
  if ((hidden || blocked) && user?.id !== w.user_id && user?.role !== 'admin') notFound()
  const mine = user?.id === w.user_id
  const forSale = w.status === 'available' || w.status === 'reserved'
  return (
    <div className="relative">
      <FlowBackdrop speed={0.15} intensity={0.7} vignette={1.0} />
      <main className="relative z-10 grid min-h-[100svh] gap-10 px-6 pb-24 pt-28 md:grid-cols-[3fr_2fr] md:gap-16 md:px-10 md:pt-32">
        <BackLink fallback="/works" className="-mb-4 justify-self-start md:col-span-2 md:-mb-8" />
        <div className="relative flex items-start justify-center rounded-2xl border border-white/15 p-2 md:p-4" style={w.image ? { background: 'rgba(5,6,8,.55)' } : tint(w.id)}>
          {w.image
            // eslint-disable-next-line @next/next/no-img-element
            ? <img src={`/uploads/${w.image}.webp`} alt={`${w.title}, ${w.author_name}`} className="max-h-[80vh] w-auto max-w-full rounded-xl object-contain" />
            : <div className="aspect-[4/5] w-full" />}
        </div>

        <div className="md:sticky md:top-28 md:self-start">
          {(hidden || blocked) && <p className="mb-3 text-xs tracking-[.2em] text-[#ff9a9a]">{blocked ? 'АВТОР ЗАБЛОКИРОВАН: РАБОТА НЕ ПОКАЗЫВАЕТСЯ НА САЙТЕ' : 'СКРЫТО С ПУБЛИЧНОГО САЙТА'}</p>}
          <h1 className="font-display text-4xl leading-tight tracking-tight md:text-5xl">{w.title}</h1>
          <p className="mt-3 text-base text-white/80">
            <Link href={`/artists/${w.author_handle}`} className="ul">{w.author_name}</Link>
          </p>
          {w.description && <p className="mt-6 whitespace-pre-line text-sm leading-relaxed text-white/80">{w.description}</p>}

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <LikeButton workId={w.id} initialLiked={user ? hasLiked(user.id, w.id) : false} initialLikes={w.likes_count} signedIn={!!user} />
            <span className="text-sm text-white/60">{compact(w.views_count)} просмотров</span>
          </div>

          <div className="mt-10 border-t border-white/15 pt-8">
            {w.status === 'not_for_sale' ? (
              <p className="text-sm text-white/60">{STATUS.not_for_sale}</p>
            ) : (
              <>
                <div className="flex items-baseline gap-4">
                  <p className="font-display text-4xl tracking-tight">{w.price ? rub(w.price) : ''}</p>
                  {!forSale && <SaleBadge w={w} />}
                  {w.status === 'reserved' && <span className="text-sm text-white/60">{STATUS.reserved}</span>}
                </div>
                <p className="mt-2 text-xs text-white/50">Оригинал. Продаёт автор, оплата и доставка по договорённости с ним.</p>
                {forSale && !mine && <div className="mt-6"><ContactReveal workId={w.id} signedIn={!!user} contact={user ? getContact(w.user_id) : null} /></div>}
              </>
            )}
            {mine && <Link href="/studio" className="ul mt-6 inline-block text-xs tracking-[.2em] text-white/70">УПРАВЛЯТЬ В КАБИНЕТЕ</Link>}
          </div>
          <a href={`mailto:kronwerk-art@gmail.com?subject=${encodeURIComponent(`Жалоба на работу #${w.id}`)}`} className="ul mt-10 inline-block text-xs text-white/40 hover:text-white/70">Пожаловаться на работу</a>
        </div>
      </main>
      {!mine && !hidden && !blocked && <ViewTracker workId={w.id} />}
      <Footer />
    </div>
  )
}
