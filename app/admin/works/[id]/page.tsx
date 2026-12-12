import Link from 'next/link'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import ConfirmButton from '@/components/ConfirmButton'
import PublicationButton from '@/components/admin/PublicationButton'
import WorkEditForm from '@/components/admin/WorkEditForm'
import { adminDeleteWork } from '@/app/admin/actions'
import { requireAdmin } from '@/lib/admin'
import { compact, PUBLICATION, tint } from '@/lib/format'
import { getWork } from '@/lib/works'

export const metadata: Metadata = { title: 'Работа: админ-панель' }

export default async function AdminWork({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin()
  const w = getWork(Number((await params).id))
  if (!w) notFound()
  const hidden = w.publication === 'hidden'
  return (
    <>
      <Link href="/admin/works" className="ul text-xs tracking-[.2em] text-white/60 hover:text-white">← К СПИСКУ</Link>
      <h1 className="font-display mt-6 text-3xl tracking-tight md:text-4xl">{w.title}</h1>

      <div className="mt-8 grid gap-10 md:grid-cols-[minmax(0,320px)_minmax(0,1fr)]">
        <div>
          <div className="relative aspect-[4/5] overflow-hidden border border-white/15" style={tint(w.id)}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {w.image && <img src={`/uploads/${w.image}.webp`} alt="" className="h-full w-full object-contain" />}
          </div>
          <dl className="mt-5 divide-y divide-white/10 border-y border-white/10 text-xs">
            {([
              ['№', String(w.id)],
              ['Автор', `${w.author_name} (@${w.author_handle})`],
              ['Загружено', new Date(w.created_at * 1000).toLocaleString('ru-RU')],
              ['Лайки / просмотры', `${compact(w.likes_count)} / ${compact(w.views_count)}`],
            ] as const).map(([k, v]) => <div key={k} className="flex justify-between gap-4 py-2.5"><dt className="text-white/50">{k}</dt><dd className="text-right">{v}</dd></div>)}
          </dl>
        </div>

        <div className="space-y-10">
          <section>
            <h2 className="mb-4 text-xs uppercase tracking-[.2em] text-white/60">Публикация</h2>
            <p className="mb-4 text-sm text-white/60">
              Сейчас: <span className={hidden ? 'text-[#ff9a9a]' : 'text-white'}>{PUBLICATION[w.publication]}</span>.
              {hidden ? ' Работа не видна на сайте. Её видят только автор и администратор.' : w.author_banned_at ? ' Автор заблокирован, поэтому работа не видна на сайте. После разблокировки она вернётся.' : ' Работа видна всем.'}
            </p>
            <div className="flex flex-wrap items-center gap-6">
              <PublicationButton id={w.id} publication={w.publication} />
              <Link href={`/works/${w.id}`} className="ul text-xs tracking-[.2em] text-white/70 hover:text-white">ОТКРЫТЬ НА САЙТЕ</Link>
            </div>
          </section>

          <section>
            <h2 className="mb-4 text-xs uppercase tracking-[.2em] text-white/60">Данные работы</h2>
            <WorkEditForm w={{ id: w.id, title: w.title, description: w.description, status: w.status, price: w.price }} />
          </section>

          <section className="border-t border-white/10 pt-8">
            <h2 className="mb-3 text-xs uppercase tracking-[.2em] text-white/60">Удаление</h2>
            <p className="mb-4 text-sm text-white/50">Удаляет работу, лайки, просмотры и файлы изображений. Отменить нельзя. Если нужно просто убрать с сайта, используйте «Скрыть».</p>
            <form action={adminDeleteWork}>
              <input type="hidden" name="id" value={w.id} />
              <ConfirmButton message={`Удалить «${w.title}» навсегда?`} className="text-xs tracking-[.2em] text-[#ff9a9a] transition-colors hover:text-white">УДАЛИТЬ НАВСЕГДА</ConfirmButton>
            </form>
          </section>
        </div>
      </div>
    </>
  )
}
