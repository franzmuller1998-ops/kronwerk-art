'use client'
import { useRouter } from 'next/navigation'
import { canGoBack } from '@/lib/navStack'

/**
 * Кнопка «Назад». Это именно <button>, а не ссылка: PageTransition перехватывает клики по любым <a href> и ведёт на их адрес.
 * Если до страницы дошли внутри сайта, возвращает на предыдущую (как кнопка браузера), иначе ведёт на запасную `fallback`.
 */
export default function BackLink({ fallback, label = 'Назад', className = '' }: { fallback: string; label?: string; className?: string }) {
  const router = useRouter()
  return (
    <button type="button" onClick={() => (canGoBack() ? router.back() : router.push(fallback))}
      className={`group inline-flex items-center gap-2 text-sm text-white/70 transition-colors hover:text-white ${className}`}>
      <span aria-hidden className="transition-transform duration-300 group-hover:-translate-x-1">←</span>{label}
    </button>
  )
}
