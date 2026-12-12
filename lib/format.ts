/** Допустимые сроки пригласительной ссылки, в днях (клиентобезопасно: используется и в форме админки). */
export const INVITE_DAYS = [1, 3, 7, 14, 30] as const

/** Дата и время в часовом поясе сайта (SITE_TZ). Использовать в серверных компонентах и передавать клиенту строкой. */
export const dateTime = (unix: number) =>
  new Intl.DateTimeFormat('ru-RU', { dateStyle: 'medium', timeStyle: 'short', timeZone: process.env.SITE_TZ ?? 'Europe/Moscow' }).format(unix * 1000)
export const rub = (n: number) => `${new Intl.NumberFormat('ru-RU').format(n).replace(/\u00a0/g, ' ')} ₽`

/** 12400 → 12.4K, 1250000 → 1.3M */
export const compact = (n: number) =>
  n >= 1e6 ? `${(n / 1e6).toFixed(1).replace(/\.0$/, '')}M` : n >= 1e3 ? `${(n / 1e3).toFixed(1).replace(/\.0$/, '')}K` : String(n)

export const STATUS = {
  not_for_sale: 'Не продаётся',
  available: 'В продаже',
  reserved: 'Забронировано',
  sold: 'Продано',
} as const
export type Status = keyof typeof STATUS

// Публикация на сайте: отдельное поле от статуса продажи.
export const PUBLICATION = { published: 'Опубликовано', hidden: 'Скрыто' } as const
export type Publication = keyof typeof PUBLICATION

// Цвета плейсхолдера карточки, пока фото не загрузилось или его нет: сепия главного фото (как палитра photo в ColorFlow).
const TINTS = ['#7a4429', '#a8734c', '#c1885a', '#bd6a4c']
export const tint = (i: number) => ({
  backgroundImage: `radial-gradient(80% 60% at 20% 18%,${TINTS[i % 4]}cc,transparent),radial-gradient(70% 60% at 82% 85%,${TINTS[(i + 2) % 4]}88,transparent)`,
})
