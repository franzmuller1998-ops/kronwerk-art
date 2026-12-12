import { adminSetPublication } from '@/app/admin/actions'
import type { Publication } from '@/lib/format'

/** Кнопка «Скрыть» или «Опубликовать» (обратимо, поэтому без подтверждения). */
export default function PublicationButton({ id, publication, className = '' }: { id: number; publication: Publication; className?: string }) {
  const hide = publication === 'published'
  return (
    <form action={adminSetPublication}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="publication" value={hide ? 'hidden' : 'published'} />
      <button type="submit" className={`text-xs tracking-[.2em] transition-colors ${hide ? 'text-white/70 hover:text-[#ff9a9a]' : 'text-[#9ae6b4] hover:text-white'} ${className}`}>{hide ? 'СКРЫТЬ' : 'ОПУБЛИКОВАТЬ'}</button>
    </form>
  )
}
