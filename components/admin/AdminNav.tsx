'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

const LINKS = [
  { href: '/admin', label: 'Обзор', exact: true },
  { href: '/admin/works', label: 'Произведения', exact: false },
  { href: '/admin/artists', label: 'Художники', exact: false },
  { href: '/admin/users', label: 'Пользователи', exact: false },
]

export default function AdminNav() {
  const path = usePathname()
  return (
    <nav className="flex gap-7 py-4 text-xs tracking-[.2em]">
      {LINKS.map((l) => {
        const on = l.exact ? path === l.href : path.startsWith(l.href)
        return <Link key={l.href} href={l.href} aria-current={on ? 'page' : undefined} className={on ? 'text-white' : 'text-white/50 transition-colors hover:text-white'}>{l.label.toUpperCase()}</Link>
      })}
    </nav>
  )
}
