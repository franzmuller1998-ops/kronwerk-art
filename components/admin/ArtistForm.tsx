'use client'
import { useActionState } from 'react'
import type { FormState } from '@/app/actions'
import { adminCreateArtist, adminUpdateArtist } from '@/app/admin/artists/actions'

const field = 'w-full border border-white/20 bg-transparent px-3 py-2 text-sm outline-none transition-colors focus:border-white/60'
const label = 'mb-1.5 block text-xs uppercase tracking-[.2em] text-white/50'
const Err = ({ msg }: { msg?: string }) => (msg ? <p className="mt-1 text-xs text-[#ff9a9a]">{msg}</p> : null)

type A = { id?: number; name: string; handle: string; contact: string; bio: string }

export default function ArtistForm({ a, mode }: { a: A; mode: 'create' | 'edit' }) {
  const [s, action, pending] = useActionState<FormState, FormData>(mode === 'create' ? adminCreateArtist : adminUpdateArtist, null)
  const e = s?.errors ?? {}, v = s?.values
  return (
    <form action={action} className="space-y-5">
      {a.id !== undefined && <input type="hidden" name="id" value={a.id} />}
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="name" className={label}>Имя или псевдоним</label>
          <input id="name" name="name" maxLength={60} defaultValue={v?.name ?? a.name} className={field} />
          <Err msg={e.name} />
        </div>
        <div>
          <label htmlFor="handle" className={label}>Ник (адрес профиля)</label>
          <input id="handle" name="handle" maxLength={24} autoCapitalize="none" spellCheck={false} defaultValue={v?.handle ?? a.handle} className={field} />
          <Err msg={e.handle} />
          {mode === 'edit' && <p className="mt-1 text-xs text-white/40">При смене ника старая ссылка на профиль перестанет работать.</p>}
        </div>
      </div>
      <div>
        <label htmlFor="contact" className={label}>Telegram для связи с покупателями</label>
        <input id="contact" name="contact" placeholder="@username" autoCapitalize="none" spellCheck={false} defaultValue={v?.contact ?? a.contact} className={field} />
        <Err msg={e.contact} />
      </div>
      <div>
        <label htmlFor="bio" className={label}>О художнике</label>
        <textarea id="bio" name="bio" rows={5} maxLength={600} defaultValue={v?.bio ?? a.bio} className={field} />
      </div>
      <div className="flex items-center gap-4">
        <button type="submit" disabled={pending} className="border border-white/40 px-6 py-2.5 text-xs tracking-[.2em] transition-colors hover:border-white hover:bg-white hover:text-[#050608] disabled:opacity-50">{mode === 'create' ? 'СОЗДАТЬ ПРОФИЛЬ' : 'СОХРАНИТЬ'}</button>
        {s?.message && <span role="status" className={`text-xs ${s.message === 'Сохранено' ? 'text-white/60' : 'text-[#ff9a9a]'}`}>{s.message}</span>}
      </div>
    </form>
  )
}
