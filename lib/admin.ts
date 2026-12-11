import { notFound, redirect } from 'next/navigation'
import { currentUser, type SessionUser } from './auth'

/**
 * Единая серверная проверка доступа администратора. Вызывать в layout/страницах /admin И в начале каждого
 * админского Server Action (layout Server Actions не защищает).
 * Не вошёл: на страницу входа. Вошёл, но не админ: 404, чтобы не раскрывать, что раздел существует.
 */
export async function requireAdmin(): Promise<SessionUser> {
  const user = await currentUser()
  if (!user) redirect('/login?next=/admin')
  if (user.role !== 'admin') notFound()
  return user
}
