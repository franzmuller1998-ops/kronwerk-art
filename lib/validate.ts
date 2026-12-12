import { STATUS, type Status } from './format'

// Ник в адресе профиля: 3–24 символа, латиница/цифры/точка/_/-; начинается с буквы или цифры, точкой не заканчивается (ilya.repin).
export const HANDLE_RE = /^[a-z0-9][a-z0-9._-]{1,22}[a-z0-9_-]$/i

/** Контакт для покупателей: только Telegram. Принимает «@name», «name» и ссылку t.me/name; возвращает «@name» или null. */
export function normalizeTelegram(raw: string): string | null {
  const name = raw.trim().replace(/^https?:\/\/(www\.)?t\.me\//i, '').replace(/^@/, '').replace(/\/$/, '')
  return /^[a-z0-9_]{5,32}$/i.test(name) ? `@${name}` : null
}
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
export const MIN_PASSWORD = 8
export const MAX_IMAGE_BYTES = 15 * 1024 * 1024 // исходник; после загрузки он сжимается до ~250 КБ

export const str = (f: FormData, k: string, max = 500) => String(f.get(k) ?? '').trim().slice(0, max)

/** Только внутренние пути: защита от open redirect через ?next=. */
export const safeNext = (n: string | null | undefined, fallback = '/studio') => (n && /^\/(?!\/)[\w\-./?=&%]*$/.test(n) ? n : fallback)

/** Тип файла по магическим байтам, а не по расширению и Content-Type. */
export function sniffImage(buf: Buffer): 'jpeg' | 'png' | 'webp' | null {
  if (buf.length > 12 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpeg'
  if (buf.length > 12 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png'
  if (buf.length > 12 && buf.subarray(0, 4).toString() === 'RIFF' && buf.subarray(8, 12).toString() === 'WEBP') return 'webp'
  return null
}

/** Статус продажи и цена из формы (автор и админ). «Не продаётся» без цены; иначе цена 100–50 000 000 ₽. Ошибки пишет в e. */
export function parseSale(f: FormData, e: Record<string, string>) {
  const status = str(f, 'status') as Status
  if (!(status in STATUS)) { e.status = 'Выберите статус'; return { status: 'not_for_sale' as Status, price: null } }
  if (status === 'not_for_sale') return { status, price: null }
  const price = Math.round(Number(String(f.get('price') ?? '').replace(/\s/g, '')))
  if (!Number.isFinite(price) || price < 100 || price > 50_000_000) e.price = 'Укажите цену в рублях: от 100 до 50 000 000'
  return { status, price }
}
