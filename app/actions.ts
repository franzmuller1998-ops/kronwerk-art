'use server'
import crypto from 'node:crypto'
import fs from 'node:fs/promises'
import path from 'node:path'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { createSession, currentUser, destroySession } from '@/lib/auth'
import { getDb, UPLOAD_DIR } from '@/lib/db'
import { clientIp, rateLimit } from '@/lib/rate'
import { HANDLE_RE, MAX_IMAGE_BYTES, MIN_PASSWORD, normalizeTelegram, safeNext, sniffImage, str } from '@/lib/validate'
import { hashPassword, verifyPassword } from '@/lib/password.mjs'
import { STATUS, type Status } from '@/lib/format'
import { compressToWebp, FULL_IMAGE, THUMB_IMAGE } from '@/lib/image'

export type FormState = { errors?: Record<string, string>; values?: Record<string, string>; message?: string } | null
const fail = (errors: Record<string, string>, f: FormData, skip: string[] = []): FormState => ({
  errors,
  values: Object.fromEntries([...f.entries()].filter(([k, v]) => typeof v === 'string' && !skip.includes(k)) as [string, string][]),
})

// ───────── аккаунт ─────────
export async function register(_: FormState, f: FormData): Promise<FormState> {
  if (str(f, 'website')) redirect('/') // honeypot: человек это поле не видит
  const ip = await clientIp()
  if (!rateLimit(`reg:${ip}`, 5, 3600_000)) return { message: 'Слишком много попыток. Попробуйте позже.' }

  const name = str(f, 'name', 60), handle = str(f, 'handle', 24).toLowerCase()
  const contactRaw = str(f, 'contact', 120), contact = normalizeTelegram(contactRaw) ?? '', password = String(f.get('password') ?? ''), e: Record<string, string> = {}
  if (name.length < 2) e.name = 'Введите имя или псевдоним'
  if (!HANDLE_RE.test(handle)) e.handle = '3–24 символа: латиница, цифры, точка, _ и -'
  if (!contact) e.contact = 'Укажите Telegram в формате @username (от 5 символов: латиница, цифры, _)'
  if (password.length < MIN_PASSWORD) e.password = `Минимум ${MIN_PASSWORD} символов`
  if (f.get('consent') !== 'on') e.consent = 'Нужно согласие на обработку персональных данных'
  if (Object.keys(e).length) return fail(e, f, ['password'])

  const db = getDb()
  if (db.prepare('SELECT 1 FROM users WHERE handle = ?').get(handle)) return fail({ handle: 'Этот ник занят' }, f, ['password'])
  // Колонка users.email осталась от первой версии (NOT NULL UNIQUE) и больше не используется: вход идёт по нику.
  // Заполняем её уникальным служебным значением, чтобы не делать разрушающую миграцию существующих баз.
  const id = db.prepare('INSERT INTO users (email, handle, name, password_hash, contact) VALUES (?,?,?,?,?)')
    .run(`${handle}@users.invalid`, handle, name, await hashPassword(password), contact).lastInsertRowid as number
  await createSession(id)
  redirect(safeNext(str(f, 'next', 200), '/studio/new'))
}

export async function login(_: FormState, f: FormData): Promise<FormState> {
  const ip = await clientIp(), handle = str(f, 'handle', 40).toLowerCase().replace(/^@/, '')
  if (!rateLimit(`login:${ip}`, 10, 600_000) || !rateLimit(`login:${handle}`, 8, 600_000)) return { message: 'Слишком много попыток. Подождите несколько минут.' }
  const row = getDb().prepare('SELECT id, password_hash, role, banned_at FROM users WHERE handle = ?').get(handle) as { id: number; password_hash: string; role: string; banned_at: number | null } | undefined
  // одинаковый ответ и для «нет такого ника», и для «неверный пароль»
  const ok = row ? await verifyPassword(String(f.get('password') ?? ''), row.password_hash) : (await hashPassword('x'), false)
  // заблокированному отвечаем так же, как при неверном пароле
  if (!row || !ok || row.banned_at) return { message: 'Неверный ник или пароль', values: { handle } }
  await createSession(row.id)
  redirect(safeNext(str(f, 'next', 200), row.role === 'admin' ? '/admin' : '/studio'))
}

export async function logout() {
  await destroySession()
  redirect('/')
}

// ───────── работы ─────────
function parseSale(f: FormData, e: Record<string, string>) {
  const status = str(f, 'status') as Status
  if (!(status in STATUS)) { e.status = 'Выберите статус'; return { status: 'not_for_sale' as Status, price: null } }
  if (status === 'not_for_sale') return { status, price: null }
  const price = Math.round(Number(String(f.get('price') ?? '').replace(/\s/g, '')))
  if (!Number.isFinite(price) || price < 100 || price > 50_000_000) e.price = 'Укажите цену в рублях: от 100 до 50 000 000'
  return { status, price }
}

export async function createWork(_: FormState, f: FormData): Promise<FormState> {
  const user = await currentUser()
  if (!user) redirect('/login?next=/studio/new')
  if (!rateLimit(`upload:${user.id}`, 20, 3600_000)) return { message: 'Лимит загрузок: 20 в час. Попробуйте позже.' }

  const title = str(f, 'title', 80), description = str(f, 'description', 1500), e: Record<string, string> = {}
  const file = f.get('image')
  if (!title) e.title = 'Назовите работу'
  const sale = parseSale(f, e)
  if (f.get('rights') !== 'on') e.rights = 'Подтвердите, что вы автор или у вас есть права на публикацию'
  let buf: Buffer | null = null
  if (!(file instanceof File) || file.size === 0) e.image = 'Загрузите фото работы'
  else if (file.size > MAX_IMAGE_BYTES) e.image = 'Файл больше 15 МБ'
  else { buf = Buffer.from(await file.arrayBuffer()); if (!sniffImage(buf)) e.image = 'Нужен JPEG, PNG или WebP' }
  if (Object.keys(e).length || !buf) return fail(e, f)

  // Сжимаем до ~250 КБ и сохраняем в WebP (lib/image.ts): подбираем качество и размер, убираем EXIF (в нём бывает геопозиция),
  // поворачиваем по ориентации. Превью для карточек (~70 КБ) делаем отдельно.
  const name = crypto.randomBytes(12).toString('hex')
  try {
    const full = await compressToWebp(buf, FULL_IMAGE)
    const thumb = await compressToWebp(buf, THUMB_IMAGE)
    await fs.mkdir(UPLOAD_DIR, { recursive: true })
    await fs.writeFile(path.join(UPLOAD_DIR, `${name}.webp`), full.buffer)
    await fs.writeFile(path.join(UPLOAD_DIR, `${name}-t.webp`), thumb.buffer)
  } catch {
    return fail({ image: 'Не удалось обработать изображение. Попробуйте другой файл.' }, f)
  }

  const id = getDb().prepare(`INSERT INTO works (user_id, title, description, image, status, price, publication) VALUES (?,?,?,?,?,?,'published')`)
    .run(user.id, title, description, name, sale.status, sale.price).lastInsertRowid
  revalidatePath('/', 'layout')
  redirect(`/works/${id}`)
}

export async function updateWork(_: FormState, f: FormData): Promise<FormState> {
  const user = await currentUser()
  if (!user) redirect('/login?next=/studio')
  const id = Number(f.get('id')), e: Record<string, string> = {}
  const sale = parseSale(f, e)
  if (e.price || e.status) return { message: e.price ?? e.status }
  const r = getDb().prepare('UPDATE works SET status = ?, price = ? WHERE id = ? AND user_id = ?').run(sale.status, sale.price, id, user.id)
  if (!r.changes) return { message: 'Работа не найдена' }
  revalidatePath('/', 'layout')
  return { message: 'Сохранено' }
}

export async function deleteWork(f: FormData) {
  const user = await currentUser()
  if (!user) redirect('/login?next=/studio')
  const id = Number(f.get('id'))
  const w = getDb().prepare('SELECT image FROM works WHERE id = ? AND user_id = ?').get(id, user.id) as { image: string | null } | undefined
  if (!w) return
  getDb().prepare('DELETE FROM works WHERE id = ?').run(id)
  if (w.image && /^[a-f0-9]{24}$/.test(w.image)) {
    await Promise.all([`${w.image}.webp`, `${w.image}-t.webp`].map((n) => fs.rm(path.join(UPLOAD_DIR, n), { force: true })))
  }
  revalidatePath('/', 'layout')
}
