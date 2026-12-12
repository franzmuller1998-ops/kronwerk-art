'use server'
import crypto from 'node:crypto'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import type { FormState } from '@/app/actions'
import { requireAdmin } from '@/lib/admin'
import { getDb } from '@/lib/db'
import { dateTime, INVITE_DAYS } from '@/lib/format'
import { createInvite, revokeInvites, UNCLAIMED } from '@/lib/invites'
import { HANDLE_RE, normalizeTelegram, str } from '@/lib/validate'

// ВАЖНО: каждое действие начинается с requireAdmin(): layout Server Actions не защищает.

const refresh = () => revalidatePath('/', 'layout')
const TELEGRAM_HINT = 'Укажите Telegram в формате @username (от 5 символов: латиница, цифры, _)'

/** Состояние формы приглашения: путь ссылки показывается один раз (в базе только хеш). */
export type InviteState = { path?: string; expires?: string; message?: string } | null

function profileFields(f: FormData, currentContact: string | null) {
  const name = str(f, 'name', 60), handle = str(f, 'handle', 24).toLowerCase(), bio = str(f, 'bio', 600), contactRaw = str(f, 'contact', 120)
  const e: Record<string, string> = {}
  if (name.length < 2) e.name = 'Введите имя или псевдоним'
  if (!HANDLE_RE.test(handle)) e.handle = '3–24 символа: латиница, цифры, точка, _ и -'
  // контакт: либо Telegram, либо прежнее значение без изменений (у старых профилей оно может быть в другом формате)
  const contact = currentContact !== null && contactRaw === currentContact ? contactRaw : normalizeTelegram(contactRaw)
  if (!contact) e.contact = TELEGRAM_HINT
  return { name, handle, bio, contact: contact ?? '', e, values: { name, handle, bio, contact: contactRaw } }
}

const isUnique = (err: unknown) => String((err as Error)?.message).includes('UNIQUE')

/** Профиль без пароля: войти в него можно только по пригласительной ссылке. */
export async function adminCreateArtist(_: FormState, f: FormData): Promise<FormState> {
  await requireAdmin()
  const p = profileFields(f, null)
  if (Object.keys(p.e).length) return { errors: p.e, values: p.values }
  const db = getDb()
  if (db.prepare('SELECT 1 FROM users WHERE handle = ?').get(p.handle)) return { errors: { handle: 'Этот ник занят' }, values: p.values }
  let id: number
  try {
    // users.email остался от первой версии (NOT NULL UNIQUE) и нигде не используется: ставим уникальное служебное значение.
    id = db.prepare('INSERT INTO users (email, handle, name, password_hash, bio, contact) VALUES (?,?,?,?,?,?)')
      .run(`invite-${crypto.randomBytes(6).toString('hex')}@users.invalid`, p.handle, p.name, UNCLAIMED, p.bio, p.contact).lastInsertRowid as number
  } catch (err) {
    if (isUnique(err)) return { errors: { handle: 'Этот ник занят' }, values: p.values }
    throw err
  }
  refresh()
  redirect(`/admin/artists/${id}`)
}

export async function adminUpdateArtist(_: FormState, f: FormData): Promise<FormState> {
  await requireAdmin()
  const id = Number(f.get('id'))
  const cur = getDb().prepare(`SELECT contact FROM users WHERE id = ? AND role = 'user'`).get(id) as { contact: string } | undefined
  if (!cur) return { message: 'Профиль не найден' }
  const p = profileFields(f, cur.contact)
  if (Object.keys(p.e).length) return { errors: p.e, values: p.values }
  if (getDb().prepare('SELECT 1 FROM users WHERE handle = ? AND id <> ?').get(p.handle, id)) return { errors: { handle: 'Этот ник занят' }, values: p.values }
  try {
    getDb().prepare('UPDATE users SET name = ?, handle = ?, bio = ?, contact = ? WHERE id = ?').run(p.name, p.handle, p.bio, p.contact, id)
  } catch (err) {
    if (isUnique(err)) return { errors: { handle: 'Этот ник занят' }, values: p.values }
    throw err
  }
  refresh()
  return { message: 'Сохранено' }
}

export async function adminCreateInvite(_: InviteState, f: FormData): Promise<InviteState> {
  await requireAdmin()
  const id = Number(f.get('id')), days = Number(f.get('days'))
  if (!(INVITE_DAYS as readonly number[]).includes(days)) return { message: 'Выберите срок действия' }
  const u = getDb().prepare(`SELECT 1 FROM users WHERE id = ? AND role = 'user' AND password_hash = ? AND banned_at IS NULL`).get(id, UNCLAIMED)
  if (!u) return { message: 'Ссылку можно создать только для профиля, в который ещё не входили' }
  const { token, expiresAt } = createInvite(id, days)
  refresh()
  return { path: `/invite/${token}`, expires: dateTime(expiresAt) }
}

export async function adminRevokeInvites(f: FormData) {
  await requireAdmin()
  const id = Number(f.get('id'))
  if (Number.isInteger(id)) { revokeInvites(id); refresh() }
}
