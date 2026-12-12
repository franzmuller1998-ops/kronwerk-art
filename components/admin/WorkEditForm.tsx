'use client'
import { useActionState } from 'react'
import type { FormState } from '@/app/actions'
import { adminUpdateWork } from '@/app/admin/actions'
import { STATUS, type Status } from '@/lib/format'

const field = 'w-full border border-white/20 bg-transparent px-3 py-2 text-sm outline-none transition-colors focus:border-white/60'
const label = 'mb-1.5 block text-xs uppercase tracking-[.2em] text-white/50'

type W = { id: number; title: string; description: string; status: Status; price: number | null }

export default function WorkEditForm({ w }: { w: W }) {
  const [s, action, pending] = useActionState<FormState, FormData>(adminUpdateWork, null)
  const err = s?.errors ?? {}
  const v = s?.values
  return (
    <form action={action} className="space-y-5">
      <input type="hidden" name="id" value={w.id} />
      <div>
        <label htmlFor="title" className={label}>Название</label>
        <input id="title" name="title" maxLength={80} defaultValue={v?.title ?? w.title} className={field} />
        {err.title && <p className="mt-1 text-xs text-[#ff9a9a]">{err.title}</p>}
      </div>
      <div>
        <label htmlFor="description" className={label}>Описание</label>
        <textarea id="description" name="description" rows={5} maxLength={1500} defaultValue={v?.description ?? w.description} className={field} />
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="status" className={label}>Статус продажи</label>
          <select id="status" name="status" defaultValue={v?.status ?? w.status} className={`${field} bg-[#050608]`}>
            {(Object.keys(STATUS) as Status[]).map((k) => <option key={k} value={k}>{STATUS[k]}</option>)}
          </select>
          {err.status && <p className="mt-1 text-xs text-[#ff9a9a]">{err.status}</p>}
        </div>
        <div>
          <label htmlFor="price" className={label}>Цена, ₽</label>
          <input id="price" name="price" inputMode="numeric" defaultValue={v?.price ?? w.price ?? ''} className={field} />
          {err.price && <p className="mt-1 text-xs text-[#ff9a9a]">{err.price}</p>}
        </div>
      </div>
      <div className="flex items-center gap-4">
        <button type="submit" disabled={pending} className="border border-white/40 px-6 py-2.5 text-xs tracking-[.2em] transition-colors hover:border-white hover:bg-white hover:text-[#050608] disabled:opacity-50">СОХРАНИТЬ</button>
        {s?.message && <span role="status" className={`text-xs ${s.message === 'Сохранено' ? 'text-white/60' : 'text-[#ff9a9a]'}`}>{s.message}</span>}
      </div>
    </form>
  )
}
