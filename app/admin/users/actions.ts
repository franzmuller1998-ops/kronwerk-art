'use server'
import { revalidatePath } from 'next/cache'
import { requireAdmin } from '@/lib/admin'
import { getDb } from '@/lib/db'
import { resetTop } from '@/lib/top'

// ВАЖНО: каждое действие начинается с requireAdmin(): layout Server Actions не защищает.
// Все действия касаются только обычных пользователей (role = 'user'): администратора заблокировать или «выкинуть» нельзя.

const refresh = () => revalidatePath('/', 'layout')
const userId = (f: FormData) => {
  const id = Number(f.get('id'))
  return Number.isInteger(id) && getDb().prepare(`SELECT 1 FROM users WHERE id = ? AND role = 'user'`).get(id) ? id : null
}

/** Блокировка: закрывает вход, завершает все сессии и скрывает работы пользователя с публичного сайта. Повторная блокировка дату не меняет. */
export async function adminBanUser(f: FormData) {
  await requireAdmin()
  const id = userId(f)
  if (id === null) return
  const db = getDb()
  db.transaction(() => {
    db.prepare('UPDATE users SET banned_at = ? WHERE id = ? AND banned_at IS NULL').run(Math.floor(Date.now() / 1000), id)
    db.prepare('DELETE FROM sessions WHERE user_id = ?').run(id)
  })()
  resetTop(); refresh()
}

/** Разблокировка: вход и работы возвращаются. Завершённые сессии не восстанавливаются: войти нужно заново. */
export async function adminUnbanUser(f: FormData) {
  await requireAdmin()
  const id = userId(f)
  if (id === null) return
  getDb().prepare('UPDATE users SET banned_at = NULL WHERE id = ?').run(id)
  resetTop(); refresh()
}

/** Завершает все действующие сессии пользователя (он остаётся незаблокированным и может войти снова). */
export async function adminEndSessions(f: FormData) {
  await requireAdmin()
  const id = userId(f)
  if (id === null) return
  getDb().prepare('DELETE FROM sessions WHERE user_id = ?').run(id)
  refresh()
}
