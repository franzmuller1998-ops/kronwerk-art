'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import ColorFlow from './ColorFlow'
import CustomCursor from './CustomCursor'
import { trackPage } from '@/lib/navStack'

type MenuLink = { label: string; href: string; color: string; accent?: boolean; external?: boolean; disabled?: boolean }
// Бургер-меню: Войти/Кабинет, Аукцион (скоро), Галерея, Маркет, KRONWERK music.
// Цвета взяты с главного фото (приглушённая сепия) и осветлены ровно настолько, чтобы читались на тёмном:
// золотистый песок, мрамор Давида, глиняная терракота, выцветший красный плащ.
const menuFor = (user: boolean): MenuLink[] => [
  user ? { label: 'Кабинет', href: '/studio', color: '#d9a56f', accent: true } : { label: 'Войти', href: '/login', color: '#d9a56f', accent: true },
  { label: 'Аукцион', href: '#auction-soon', color: '#ffffff', disabled: true },
  { label: 'Галерея', href: '/works', color: '#ecd5b6' },
  { label: 'Маркет', href: '/works?sale=1', color: '#c98457' },
  { label: 'KRONWERK music', href: 'https://kronwerk-music.ru/', color: '#bd6a4c', external: true },
]
const Logo = ({ onClick }: { onClick?: () => void }) => (
  <Link href="/" onClick={onClick} className="font-display block leading-[.95]"><b className="text-[15px] font-bold tracking-tight">KRONWERK</b><span className="block text-[15px] font-light tracking-wide">Art</span></Link>
)

export default function Navigation({ signedIn = false }: { signedIn?: boolean }) {
  const menu = menuFor(signedIn)
  const [open, setOpen] = useState(false)
  const [hover, setHover] = useState<string | null>(null)
  const pathname = usePathname()
  const reduceMotion = useReducedMotion()

  // Close on any route change (logo link, browser back/forward), not only on menu item clicks.
  useEffect(() => { setOpen(false); trackPage(pathname) }, [pathname])

  useEffect(() => {
    // mouseleave never fires when the menu unmounts under the cursor, so reset the hover colour here.
    if (!open) { setHover(null); return }
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    addEventListener('keydown', key)
    return () => { document.body.style.overflow = overflow; removeEventListener('keydown', key) }
  }, [open])

  return (
    <>
      <CustomCursor />
      <header className="fixed inset-x-0 top-0 z-40 flex items-start justify-between px-6 py-6 md:px-10">
        <Logo />
        <nav className="flex items-center gap-8 text-[13px]">
          {signedIn
            ? <Link href="/studio/new" className="rounded-full border border-white/70 px-4 py-1.5 text-white transition-colors hover:border-white hover:bg-white hover:text-[#050608]">Опубликовать</Link>
            : <Link href="/register" className="rounded-full border border-white/70 px-4 py-1.5 text-white transition-colors hover:border-white hover:bg-white hover:text-[#050608]">Регистрация</Link>}
          {/* Аукцион: полупрозрачный, не кликается, подпись «скоро» под ним */}
          <span aria-disabled="true" className="relative hidden cursor-default select-none text-white/40 [text-shadow:0_0_8px_rgba(5,6,8,.9)] md:block">
            Аукцион
            <span className="absolute inset-x-0 top-full mt-0.5 text-center text-[9px] uppercase tracking-[.15em] text-white/70 [text-shadow:0_0_6px_rgba(5,6,8,1),0_0_2px_rgba(5,6,8,1)]">скоро</span>
          </span>
          <Link href="/works" className="ul hidden text-white/80 transition-opacity hover:text-white md:block">Галерея</Link>
          <Link href="/works?sale=1" className="ul hidden text-white/80 transition-opacity hover:text-white md:block">Маркет</Link>
          <button aria-label="Меню" aria-expanded={open} aria-controls="site-menu" onClick={() => setOpen(true)} className="group flex h-6 w-7 flex-col justify-center gap-[5px]">
            {[0, 1, 2].map((i) => <span key={i} className="h-px w-full origin-right bg-white transition-transform group-hover:scale-x-75" />)}
          </button>
        </nav>
      </header>
      <AnimatePresence>
        {open && (
          <motion.div id="site-menu" role="dialog" aria-modal="true" aria-label="Меню" className="fixed inset-0 z-50 bg-[#050608]" initial={{ clipPath: 'inset(0 0 100% 0)' }} animate={{ clipPath: 'inset(0 0 0% 0)' }} exit={{ clipPath: 'inset(0 0 100% 0)' }} transition={{ duration: reduceMotion ? 0 : 0.5, ease: [0.76, 0, 0.24, 1] }}>
            <ColorFlow palette="photo" colors={hover ? [hover, hover, '#714429', '#a8734c'] : undefined} className="absolute inset-0 opacity-80" />
            <div className="relative flex h-full flex-col justify-between px-6 py-6 md:px-10">
              <div className="flex items-start justify-between"><Logo onClick={() => setOpen(false)} /><button onClick={() => setOpen(false)} className="text-[13px] tracking-widest">ЗАКРЫТЬ ✕</button></div>
              <ul className="space-y-[1vw]">
                {menu.map(({ label, href, color, accent, external, disabled }, i) => (
                  <li key={href} onMouseEnter={() => !disabled && setHover(color)} onMouseLeave={() => !disabled && setHover(null)}>
                    {(() => {
                      // одинаковый размер у всех вкладок; 8.8vw подобран так, чтобы самая длинная («KRONWERK MUSIC») помещалась с экрана 320 px
                      const cls = `font-display group flex items-baseline gap-[3vw] leading-[1.05] tracking-tight text-[8.8vw] md:text-[7vw]`
                      const inner = (
                        <>
                          <span className="text-[.35em] font-light text-white/50">0{i + 1}</span>
                          <span data-cursor="lg" className={`transition-colors duration-500 ${disabled ? 'text-white/35' : `group-hover:text-[var(--c)] ${accent ? 'text-[var(--c)]' : ''}`}`}>{label.toUpperCase()}</span>
                          {disabled && <span className="ml-1 self-center text-[.16em] font-sans font-normal uppercase tracking-[.15em] text-white/35">скоро</span>}
                          {external && <span className="sr-only"> (откроется в новой вкладке)</span>}
                        </>
                      )
                      if (disabled) return <div aria-disabled="true" className={`${cls} cursor-default select-none opacity-70`}>{inner}</div>
                      return external
                        ? <a href={href} target="_blank" rel="noopener noreferrer" onClick={() => setOpen(false)} className={cls} style={{ ['--c' as string]: color }}>{inner}</a>
                        : <Link href={href} onClick={() => setOpen(false)} className={cls} style={{ ['--c' as string]: color }}>{inner}</Link>
                    })()}
                  </li>
                ))}
              </ul>
              <div className="grid gap-1 text-xs text-white/50">
                <a href="mailto:kronwerk-art@gmail.com" className="ul justify-self-start">kronwerk-art@gmail.com</a>
                <a href="tel:+79011079360" className="ul justify-self-start">8 901 107 93 60 Георгий</a>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
