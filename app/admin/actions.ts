'use server'
import fs from 'node:fs/promises'
import path from 'node:path'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import type { FormState } from '@/app/actions'
import { requireAdmin } from '@/lib/admin'
import { dayKey, getDb, UPLOAD_DIR } from '@/lib/db'
import { parseSale, str } from '@/lib/validate'

// ВАЖНО: каждое действие начинается с requireAdmin(): layout Server Actions не защищает.

const refresh = () => revalidatePath('/', 'layout')
/** Сбрасывает снимок «Топа дня»: при следующем показе он пересчитается и не будет без скрытой работы. */
const resetTop = () => getDb().prepare('DELETE FROM top_daily WHERE day = ?').run(dayKey())

/** Скрыть работу с публичного сайта или снова опубликовать. Статус продажи не меняется. */
export async function adminSetPublication(f: FormData) {
  await requireAdmin()
  const id = Number(f.get('id')), publication = str(f, 'publication')
  if (!Number.isInteger(id) || (publication !== 'published' && publication !== 'hidden')) return
  const r = getDb().prepare('UPDATE works SET publication = ? WHERE id = ?').run(publication, id)
  if (r.changes) { resetTop(); refresh() }
}

export async function adminUpdateWork(_: FormState, f: FormData): Promise<FormState> {
  await requireAdmin()
  const id = Number(f.get('id')), e: Record<string, string> = {}
  const title = str(f, 'title', 80), description = str(f, 'description', 1500)
  if (!title) e.title = 'Название не может быть пустым'
  const sale = parseSale(f, e)
  if (Object.keys(e).length) return { errors: e, values: { title, description, status: str(f, 'status'), price: str(f, 'price', 20) } }
  const r = getDb().prepare('UPDATE works SET title = ?, description = ?, status = ?, price = ? WHERE id = ?').run(title, description, sale.status, sale.price, id)
  if (!r.changes) return { message: 'Работа не найдена' }
  refresh()
  return { message: 'Сохранено' }
}

/** Удаляет работу насовсем вместе с файлами изображений. Подтверждение запрашивает форма (ConfirmButton). */
export async function adminDeleteWork(f: FormData) {
  await requireAdmin()
  const id = Number(f.get('id'))
  const w = getDb().prepare('SELECT image FROM works WHERE id = ?').get(id) as { image: string | null } | undefined
  if (!w) redirect('/admin/works')
  getDb().prepare('DELETE FROM works WHERE id = ?').run(id)
  if (w.image && /^[a-f0-9]{24}$/.test(w.image)) {
    await Promise.all([`${w.image}.webp`, `${w.image}-t.webp`].map((n) => fs.rm(path.join(UPLOAD_DIR, n), { force: true })))
  }
  resetTop(); refresh()
  redirect('/admin/works')
}
