'use client'
import { useActionState, useState } from 'react'
import { adminCreateInvite, adminRevokeInvites, type InviteState } from '@/app/admin/artists/actions'
import { INVITE_DAYS } from '@/lib/format'

const field = 'border border-white/20 bg-[#050608] px-3 py-2 text-sm outline-none transition-colors focus:border-white/60'
const dayWord = (d: number) => (d === 1 ? 'день' : d < 5 ? 'дня' : 'дней')

/** unclaimed: профиль ещё без пароля. activeUntil: до какого времени действует уже созданная ссылка (строка с сервера) или null. */
export default function InvitePanel({ id, unclaimed, activeUntil }: { id: number; unclaimed: boolean; activeUntil: string | null }) {
  const [s, action, pending] = useActionState<InviteState, FormData>(adminCreateInvite, null)
  const [copied, setCopied] = useState(false)
  if (!unclaimed) return <p className="text-sm text-white/60">Владелец уже вошёл в этот профиль со своим паролем, приглашение не нужно.</p>
  const link = s?.path ? `${window.location.origin}${s.path}` : ''
  return (
    <div className="space-y-5">
      <p className="text-sm leading-relaxed text-white/60">
        В профиль ещё никто не входил. Создайте одноразовую ссылку и отправьте её художнику сами: по ссылке он задаст пароль и войдёт в кабинет.
        Новая ссылка аннулирует прежнюю.
      </p>
      {activeUntil && !link && <p className="text-xs text-white/50">Есть действующая ссылка до {activeUntil}. Сама ссылка нигде не хранится и повторно не показывается.</p>}
      <form action={action} className="flex flex-wrap items-center gap-3">
        <input type="hidden" name="id" value={id} />
        <select name="days" defaultValue="7" aria-label="Срок действия" className={field}>
          {INVITE_DAYS.map((d) => <option key={d} value={d}>{d} {dayWord(d)}</option>)}
        </select>
        <button type="submit" disabled={pending} className="border border-white/40 px-5 py-2 text-xs tracking-[.2em] transition-colors hover:border-white hover:bg-white hover:text-[#050608] disabled:opacity-50">СОЗДАТЬ ССЫЛКУ</button>
      </form>
      {s?.message && <p role="alert" className="text-xs text-[#ff9a9a]">{s.message}</p>}
      {link && (
        <div className="space-y-2 border border-white/20 p-4">
          <p className="text-xs text-white/60">Ссылка действует до {s?.expires}. Скопируйте её сейчас: после закрытия страницы увидеть её будет нельзя.</p>
          <input readOnly value={link} onFocus={(e) => e.target.select()} aria-label="Пригласительная ссылка" className="w-full border border-white/20 bg-transparent px-3 py-2 text-xs outline-none" />
          <button type="button" onClick={async () => { try { await navigator.clipboard.writeText(link); setCopied(true) } catch { /* поле выше можно скопировать вручную */ } }} className="text-xs tracking-[.2em] text-white/80 hover:text-white">{copied ? 'СКОПИРОВАНО' : 'СКОПИРОВАТЬ'}</button>
        </div>
      )}
      {activeUntil && (
        <form action={adminRevokeInvites}>
          <input type="hidden" name="id" value={id} />
          <button type="submit" className="text-xs tracking-[.2em] text-white/50 transition-colors hover:text-[#ff9a9a]">ОТОЗВАТЬ ДЕЙСТВУЮЩУЮ ССЫЛКУ</button>
        </form>
      )}
    </div>
  )
}
