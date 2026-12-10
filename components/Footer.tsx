import Link from 'next/link'

export default function Footer() {
  return (
    <footer className="relative z-10 border-t border-white/10 px-6 py-10 md:px-10">
      <div className="flex flex-wrap items-end justify-between gap-8">
        <Link href="/" className="font-display block leading-[.95]"><b className="text-[15px] font-bold tracking-tight">KRONWERK</b><span className="block text-[15px] font-light tracking-wide">Art</span></Link>
        <nav className="flex gap-6 text-xs text-white/70">
          <Link href="/rules" className="ul hover:text-white">Правила</Link>
          <a href="mailto:kronwerk-art@gmail.com" className="ul hover:text-white">Контакты</a>
        </nav>
        <div className="text-xs leading-relaxed text-white/50 md:text-right">
          <p>© KRONWERK Art 2026. Все права защищены.</p>
          <p className="mt-3">Плательщик налога на профессиональный доход:<br />Луценко Георгий Юрьевич, ИНН 235207424708</p>
        </div>
      </div>
    </footer>
  )
}
