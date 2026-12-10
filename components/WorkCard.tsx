import Link from 'next/link'
import { compact, rub, tint } from '@/lib/format'
import type { Work } from '@/lib/works'

const Heart = () => <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className="h-3.5 w-3.5"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" /></svg>
const Eye = () => <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className="h-3.5 w-3.5"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></svg>

/** Цена видна прямо на карточке, чтобы Маркет был заметен с любой страницы. */
export function SaleBadge({ w, className = '' }: { w: Pick<Work, 'status' | 'price'>; className?: string }) {
  if (w.status === 'not_for_sale') return null
  const label = w.status === 'sold' ? 'Продано' : w.status === 'reserved' ? 'Бронь' : rub(w.price ?? 0)
  const tone = w.status === 'available' ? 'bg-white text-[#050608]' : 'bg-black/60 text-white/80 backdrop-blur'
  return <span className={`rounded-full px-3 py-1 text-[11px] font-medium tracking-wide ${tone} ${className}`}>{label}</span>
}

export default function WorkCard({ w, rank, priority = false, className = '', thick = false }: { w: Work; rank?: number; priority?: boolean; className?: string; thick?: boolean }) {
  return (
    <li className={`group relative min-w-0 ${className}`}>
      <Link href={`/works/${w.id}`} className="block">
        <div className={`relative aspect-[4/5] overflow-hidden rounded-2xl border transition-colors duration-500 ${thick ? 'border-4 border-white/40 group-hover:border-white/80 group-focus-within:border-white/80' : 'border-white/15 group-hover:border-white/60 group-focus-within:border-white/60'}`} style={tint(w.id)}>
          {w.image && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={`/uploads/${w.image}-t.webp`} alt={`${w.title}, ${w.author_name}`} width={640} height={800} loading={priority ? 'eager' : 'lazy'} draggable={false}
              className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(.22,1,.36,1)] group-hover:scale-[1.04]" />
          )}
          {rank && <span className="absolute left-0 top-0 flex h-9 w-9 items-center justify-center rounded-br-xl bg-black/75 text-sm">{rank}</span>}
          <SaleBadge w={w} className="absolute bottom-3 right-3" />
        </div>
        <div className="mt-3 flex items-baseline justify-between gap-3">
          <h3 data-cursor="lg" className="font-display truncate text-[15px] tracking-tight">{w.title}</h3>
          <p className="flex shrink-0 items-center gap-3 text-xs text-white/70">
            <span className="flex items-center gap-1"><Heart />{compact(w.likes_count)}</span>
            <span className="flex items-center gap-1"><Eye />{compact(w.views_count)}</span>
          </p>
        </div>
      </Link>
      <p className="mt-1 text-xs text-white/60">
        <Link href={`/artists/${w.author_handle}`} className="ul transition-colors hover:text-white">{w.author_name}</Link>
      </p>
    </li>
  )
}
