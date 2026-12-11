import Link from 'next/link'
import type { Metadata } from 'next'
import FlowBackdrop from '@/components/FlowBackdrop'
import WorkCard from '@/components/WorkCard'
import Footer from '@/components/Footer'
import { isSort, listWorks, type Sort } from '@/lib/works'

export const metadata: Metadata = { title: 'Галерея' }
const SORTS: [Sort, string][] = [['new', 'Новые'], ['likes', 'Популярные'], ['views', 'Просматриваемые']]

export default async function Works({ searchParams }: { searchParams: Promise<{ sort?: string; sale?: string; q?: string; page?: string }> }) {
  const sp = await searchParams
  const sort: Sort = isSort(sp.sort) ? sp.sort : 'new'
  const sale = sp.sale === '1'
  const q = (sp.q ?? '').trim().slice(0, 60)
  const page = Math.max(1, Math.floor(Number(sp.page)) || 1)
  const { items, total, pages } = listWorks({ sort, sale, q, page })
  const href = (o: Record<string, string | number | undefined>) => {
    const p = new URLSearchParams()
    const m = { sort: sort === 'new' ? undefined : sort, sale: sale ? '1' : undefined, q: q || undefined, page: undefined, ...o }
    for (const [k, v] of Object.entries(m)) if (v) p.set(k, String(v))
    const s = p.toString()
    return `/works${s ? `?${s}` : ''}`
  }
  const pill = (on: boolean) => `rounded-full border px-4 py-2 text-sm transition-colors ${on ? 'border-white bg-white text-[#050608]' : 'border-white/25 hover:border-white'}`
  return (
    <div className="relative">
      <FlowBackdrop speed={0.18} intensity={0.8} vignette={1.0} />
      <main className="relative z-10 min-h-[100svh] px-6 pb-24 pt-32 md:px-10">
        <h1 className="font-display text-5xl tracking-tight md:text-7xl">{sale ? 'Маркет' : 'Галерея'}</h1>
        <p className="mt-3 text-sm text-white/70">{total} {total % 10 === 1 && total % 100 !== 11 ? 'работа' : [2, 3, 4].includes(total % 10) && ![12, 13, 14].includes(total % 100) ? 'работы' : 'работ'}{sale ? ' в продаже' : ''}</p>
        <div className="mt-8 flex flex-wrap items-center gap-2">
          <Link href={href({ sale: undefined })} className={pill(!sale)}>Все</Link>
          <Link href={href({ sale: '1' })} className={pill(sale)}>Продаются</Link>
          <span className="mx-2 hidden h-5 w-px bg-white/20 md:block" />
          {SORTS.map(([k, l]) => <Link key={k} href={href({ sort: k === 'new' ? undefined : k })} className={pill(sort === k)}>{l}</Link>)}
          <form action="/works" className="ml-auto w-full md:w-64">
            {sort !== 'new' && <input type="hidden" name="sort" value={sort} />}{sale && <input type="hidden" name="sale" value="1" />}
            <input name="q" defaultValue={q} placeholder="Поиск по названию или автору" aria-label="Поиск" className="w-full rounded-full border border-white/25 bg-transparent px-4 py-2 text-sm outline-none transition-colors placeholder:text-white/40 focus:border-white" />
          </form>
        </div>
        {items.length ? (
          <ul className="mt-10 grid grid-cols-2 gap-4 md:grid-cols-3 md:gap-5 lg:grid-cols-4">{items.map((w, i) => <WorkCard key={w.id} w={w} priority={i < 4} />)}</ul>
        ) : <p className="mt-16 text-white/70">Ничего не найдено.</p>}
        {pages > 1 && (
          <nav aria-label="Страницы" className="mt-12 flex items-center gap-6 text-sm">
            {page > 1 && <Link href={href({ page: page - 1 })} className="ul">← Назад</Link>}
            <span className="text-white/60">{page} / {pages}</span>
            {page < pages && <Link href={href({ page: page + 1 })} className="ul">Дальше →</Link>}
          </nav>
        )}
      </main>
      <Footer />
    </div>
  )
}
