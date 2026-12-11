import Link from 'next/link'
import ScrollLink from '@/components/ScrollLink'
import Magnetic from '@/components/Magnetic'
import FlowBackdrop from '@/components/FlowBackdrop'
import WorkCard from '@/components/WorkCard'
import WorkCarousel from '@/components/WorkCarousel'
import Footer from '@/components/Footer'
import { currentUser } from '@/lib/auth'
import { tint } from '@/lib/format'
import { getTop } from '@/lib/top'
import { latestWorks } from '@/lib/works'

const Gavel = () => <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6 md:h-9 md:w-9"><path d="m14.5 12.5-8 8a2.119 2.119 0 1 1-3-3l8-8" /><path d="m16 16 6-6" /><path d="m8 8 6-6" /><path d="m9 7 8 8" /><path d="m21 11-8-8" /></svg>
const Bag = () => <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" className="h-6 w-6 md:h-9 md:w-9"><path d="M5 8h14l-1 12H6L5 8zM9 8V6a3 3 0 0 1 6 0v2" /></svg>
const People = () => <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" className="h-6 w-6 md:h-9 md:w-9"><circle cx="9" cy="8" r="3.2" /><path d="M3 20c0-3.5 2.7-6 6-6s6 2.5 6 6M16 5.2a3.2 3.2 0 0 1 0 5.6M17.5 14.3c2.2.6 3.5 2.6 3.5 5.7" /></svg>

export default async function Home() {
  const user = await currentUser()
  const top = getTop()
  const fresh = latestWorks(6)
  return (
    <div className="relative">
      {/* Переливание цветов: sticky-фон на всю страницу, как на остальных страницах. Он стоит на месте, а контент
          скроллится поверх; на первом экране он виден сквозь растворённые верх и низ фото и под панелью с блюром. */}
      <FlowBackdrop palette="warm" speed={0.22} intensity={0.95} vignette={0.75} />
      {/* Первый экран: hero с фото и панель Аукцион/Market/Community под ним; вместе они всегда занимают ровно один экран. */}
      <div className="relative z-10 flex min-h-[100svh] flex-col">
      <section className="relative min-h-[460px] flex-1 overflow-hidden">
        {/* Фото: на телефоне вертикальное (hero-main.webp), с md — горизонтальное (hero-main-desktop.webp).
            Маска растворяет верх (фермы, дым) и низ (толпа) фото, там просвечивает переливание из FlowBackdrop;
            середина с Давидом остаётся непрозрачной.
            md+: фото вписано по высоте hero (рамка с пропорциями 1672×941), а не растянуто по ширине экрана, поэтому
            оно не увеличивается и Давид всегда виден целиком. На широких экранах края фото растворяются в
            переливании (горизонтальная маска на рамке), на узких лишнее по бокам обрезается. Рамка сдвинута вправо
            (точка 58% фото на 58% ширины экрана), чтобы Давид не уходил под текст слева. */}
        <div className="absolute inset-0 md:inset-auto md:left-[58%] md:top-0 md:aspect-[1672/941] md:h-full md:-translate-x-[58%] md:[mask-image:linear-gradient(to_right,transparent_0%,#000_14%,#000_86%,transparent_100%)] md:[-webkit-mask-image:linear-gradient(to_right,transparent_0%,#000_14%,#000_86%,transparent_100%)]">
          <picture>
            <source media="(min-width: 768px)" srcSet="/hero-main-desktop.webp" width={1672} height={941} />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/hero-main.webp" alt="" aria-hidden width={941} height={1600} fetchPriority="high" decoding="async" draggable={false}
              className="absolute inset-0 h-full w-full select-none object-cover object-top [mask-image:linear-gradient(to_bottom,transparent_0%,#000_24%,#000_54%,transparent_86%)] [-webkit-mask-image:linear-gradient(to_bottom,transparent_0%,#000_24%,#000_54%,transparent_86%)] md:object-center md:[mask-image:linear-gradient(to_bottom,transparent_0%,#000_14%,#000_66%,transparent_98%)] md:[-webkit-mask-image:linear-gradient(to_bottom,transparent_0%,#000_14%,#000_66%,transparent_98%)]" />
          </picture>
        </div>
        {/* затемнение: сверху ради шапки, снизу и слева ради текста (лёгкое, чтобы переливание оставалось видно) */}
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-[#050608]/60 to-transparent" />
        <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-[58%] bg-gradient-to-t from-[#050608]/75 via-[#050608]/40 to-transparent" />
        <div aria-hidden className="pointer-events-none absolute inset-y-0 left-0 w-[50%] bg-gradient-to-r from-[#050608]/60 to-transparent max-md:hidden" />

        <div className="absolute inset-0 z-10 flex flex-col items-start justify-end px-6 pb-9 md:px-10 md:pb-14">
          {/* «KRONWERK» и «Art» двумя строками, как в макете; под ними перо-подчёркивание с планом кронверка (рисуется слева направо). */}
          <h1 className="kw-underline font-display w-fit text-[11.5vw] leading-[.92] md:text-[8vw] lg:text-[6vw]">
            <span className="block font-extrabold uppercase tracking-[-.055em] md:tracking-[-.04em]">KRONWERK</span>
            <span className="block font-extralight tracking-[.01em]">Art</span>
            <svg aria-hidden viewBox="0 0 1000 80" fill="none">
              <path className="md:hidden" pathLength={1} d="M30 42 C220 34 470 50 700 40 C760 37 790 40 812 40 L822 86 L806 110 L846 98 L868 98 L888 126 L908 98 L930 98 L970 110 L954 86 L964 40 L990 40" />
              <path className="max-md:hidden" pathLength={1} d="M30 42 C220 34 470 50 700 40 C760 37 800 40 850 40 L855 63 L847 75 L867 69 L878 69 L888 83 L898 69 L909 69 L929 75 L921 63 L926 40 L990 40" />
            </svg>
          </h1>
          <p className="mt-7 max-w-[88%] text-[4.6vw] leading-snug text-white [text-shadow:0_1px_14px_rgba(0,0,0,.7)] md:mt-8 md:max-w-md md:text-xl">Там, где искусство получает признание и уходит с торгов.</p>
          <Magnetic className="mt-7 inline-block md:mt-9">
            <Link href={user ? '/studio/new' : '/register'}
              className="inline-flex w-[58vw] min-w-[200px] max-w-[280px] items-center justify-center gap-3 rounded-full bg-gradient-to-r from-[#b85a26] to-[#7d2f1b] py-4 text-[15px] font-medium text-white shadow-[0_10px_34px_-10px_rgba(184,90,38,.75)] transition-[filter,transform] duration-300 hover:brightness-110 md:w-auto md:max-w-none md:px-10 md:text-base">
              {user ? 'Опубликовать' : 'Регистрация'} <span aria-hidden>→</span>
            </Link>
          </Magnetic>
          <ScrollLink to="top-day" className="mt-6 flex items-center gap-3 self-center text-[15px] text-white/80 [text-shadow:0_1px_10px_rgba(0,0,0,.7)] transition-colors hover:text-white md:self-start">
            <span aria-hidden>↓</span>Узнать больше
          </ScrollLink>
        </div>
        {/* едва заметная нижняя полоса */}
        <div aria-hidden className="pointer-events-none absolute inset-x-6 bottom-0 z-30 h-px bg-white/[.12] md:inset-x-10" />
      </section>

      <section className="relative hidden shrink-0 bg-[#050608]/60 px-6 py-5 backdrop-blur-sm md:block md:px-10 md:py-7">
        <ul className="grid grid-cols-3 gap-3 md:gap-8 md:divide-x md:divide-white/15">
          {[
            [<Gavel key="a" />, 'Аукцион', 'Торги за оригиналы', 'Скоро'],
            [<Bag key="m" />, 'Market', 'Покупка и продажа произведений', ''],
            [<People key="c" />, 'Community', 'Сообщество творческих людей', ''],
          ].map(([icon, name, text, soon], i) => (
            <li key={String(name)} className={`flex flex-col items-center gap-2 text-center md:flex-row md:gap-5 md:text-left ${i ? 'md:pl-10' : ''}`}>
              <span className="text-white/90">{icon}</span>
              <span>
                <span className="font-display flex items-center justify-center gap-3 text-sm tracking-tight md:justify-start md:text-xl">{name}{soon && <span className="rounded-full border border-white/30 px-2 py-0.5 text-[10px] font-normal uppercase tracking-[.15em] text-white/70 max-md:hidden">{soon}</span>}</span>
                <span className="mt-1 block text-[11px] leading-tight text-white/70 md:text-sm">{text}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>
      </div>

      <section id="top-day" aria-labelledby="top-title" className="relative z-10 bg-[#050608] px-6 py-20 md:px-10 md:py-28">
        <div className="flex items-end justify-between gap-6">
          <h2 id="top-title" className="font-display text-4xl tracking-tight md:text-6xl">Топ дня</h2>
          <Link href="/works?sort=likes" className="ul text-sm text-white/80 hover:text-white">Вся галерея →</Link>
        </div>
        {top.length ? (
          <>
            {/* lg+: сетка на 5 колонок, 4 занято, 5-е место намеренно пустое (карточки чуть меньше) */}
            <ul className="mt-14 hidden gap-5 md:grid md:grid-cols-4 lg:grid-cols-5">
              {top.map((w) => <WorkCard key={w.id} w={w} rank={w.rank} priority />)}
            </ul>
            <WorkCarousel works={top} ranked label="Топ дня" />
          </>
        ) : (
          <p className="mt-10 max-w-md text-white/70">Пока на платформе нет работ. <Link href="/register" className="ul text-white">Станьте первым</Link>: опубликуйте работу, и она сразу попадёт в ленту.</p>
        )}
        <p className="mt-10 max-w-xl text-xs leading-relaxed text-white/50">Рейтинг считается по лайкам за последние сутки и уникальным просмотрам за сегодня и обновляется каждые несколько минут.</p>
      </section>

      <section className="relative z-10 grid gap-12 bg-[#050608] px-6 pb-24 md:grid-cols-[minmax(260px,1fr)_2fr] md:gap-16 md:px-10 md:pb-32">
        <div className="self-center">
          <h2 className="font-display text-5xl font-extrabold leading-[1.02] tracking-tight md:text-6xl">Открывай.<br />Участвуй.<br />Покупай.</h2>
          <p className="mt-6 max-w-sm text-sm leading-relaxed text-white/70">Арт-платформа нового поколения для художников, дизайнеров и ценителей современного искусства. Оригиналы продают сами авторы, без комиссии и посредников.</p>
          <Link href="/works" className="mt-8 inline-flex items-center gap-3 rounded-full border border-white/70 px-7 py-2.5 text-sm transition-colors hover:border-white hover:bg-white hover:text-[#050608]">Перейти в каталог <span aria-hidden>→</span></Link>
        </div>
        {fresh.length > 0 && (
          <ul className="grid auto-rows-[26vw] grid-cols-3 gap-3 md:auto-rows-[11vw] md:gap-4">
            {fresh.map((w, i) => (
              <li key={w.id} className={i === 0 ? 'row-span-2' : ''}>
                <Link href={`/works/${w.id}`} aria-label={`${w.title}, ${w.author_name}`} className="group relative block h-full overflow-hidden rounded-xl border border-white/10" style={tint(w.id)}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {w.image && <img src={`/uploads/${w.image}-t.webp`} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <Footer />
    </div>
  )
}
