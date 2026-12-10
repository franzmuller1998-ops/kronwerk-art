import WorkCard from './WorkCard'
import type { Work } from '@/lib/works'

/**
 * Карусель работ для телефона. Тот же приём, что в ArtistCarousel kronwerk-music: обычный горизонтальный скролл
 * с CSS scroll-snap (листается пальцем), карточки по 72vw, прокрутка доходит до края экрана (-mx-6 при отступе секции px-6).
 * Скрыта с md и выше: там работает обычная сетка.
 */
export default function WorkCarousel({ works, label, ranked = false }: { works: (Work & { rank?: number })[]; label: string; ranked?: boolean }) {
  if (!works.length) return null
  return (
    <div role="region" aria-roledescription="карусель" aria-label={label} className="-mx-6 mt-10 md:hidden">
      <ul className="flex snap-x snap-mandatory gap-4 overflow-x-auto px-6 pb-2 pt-2 scroll-px-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {works.map((w, i) => <WorkCard key={w.id} w={w} rank={ranked ? w.rank : undefined} priority={i < 2} thick className="w-[72vw] max-w-[320px] shrink-0 snap-start" />)}
      </ul>
    </div>
  )
}
