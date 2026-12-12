'use client'
import Link from 'next/link'
import { useActionState } from 'react'
import { deleteWork, updateWork, type FormState } from '@/app/actions'
import { compact, STATUS, tint, type Status } from '@/lib/format'
import type { Work } from '@/lib/works'
import ConfirmButton from './ConfirmButton'

const field = 'rounded-full border border-white/25 bg-transparent px-4 py-2 text-sm outline-none transition-colors focus:border-white'

export default function StudioWorkRow({ w }: { w: Work }) {
  const [s, action, pending] = useActionState<FormState, FormData>(updateWork, null)
  return (
    <li className="flex flex-wrap items-center gap-5 border-t border-white/10 py-5 first:border-t-0">
      <Link href={`/works/${w.id}`} className="relative h-20 w-16 shrink-0 overflow-hidden rounded-lg border border-white/15" style={tint(w.id)}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {w.image && <img src={`/uploads/${w.image}-t.webp`} alt="" className="h-full w-full object-cover" />}
      </Link>
      <div className="min-w-[140px] flex-1">
        <Link href={`/works/${w.id}`} className="font-display ul text-lg tracking-tight">{w.title}</Link>
        {w.publication === 'hidden' && <span className="ml-3 rounded-full border border-[#ff9a9a]/50 px-2.5 py-0.5 align-middle text-[10px] tracking-[.2em] text-[#ff9a9a]" title="Работа не показывается на сайте">СКРЫТО</span>}
        <p className="mt-1 text-xs text-white/60">♥ {compact(w.likes_count)} · 👁 {compact(w.views_count)}</p>
      </div>
      <form action={action} className="flex flex-wrap items-center gap-2">
        <input type="hidden" name="id" value={w.id} />
        <select name="status" defaultValue={w.status} aria-label="Статус" className={`${field} bg-[#050608]`}>
          {(Object.keys(STATUS) as Status[]).map((k) => <option key={k} value={k}>{STATUS[k]}</option>)}
        </select>
        <input name="price" inputMode="numeric" placeholder="Цена, ₽" aria-label="Цена в рублях" defaultValue={w.price ?? ''} className={`${field} w-28`} />
        <button type="submit" disabled={pending} className="rounded-full border border-white/40 px-5 py-2 text-xs tracking-[.2em] transition-colors hover:border-white hover:bg-white hover:text-[#050608] disabled:opacity-50">СОХРАНИТЬ</button>
        {s?.message && <span role="status" className={`text-xs ${s.message === 'Сохранено' ? 'text-white/60' : 'text-[#ff9a9a]'}`}>{s.message}</span>}
      </form>
      <form action={deleteWork}>
        <input type="hidden" name="id" value={w.id} />
        <ConfirmButton message={`Удалить «${w.title}»? Это нельзя отменить.`} className="text-xs tracking-[.2em] text-white/40 transition-colors hover:text-[#ff9a9a]">УДАЛИТЬ</ConfirmButton>
      </form>
    </li>
  )
}
