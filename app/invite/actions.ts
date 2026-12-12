'use server'
import { redirect } from 'next/navigation'
import type { FormState } from '@/app/actions'
import { createSession } from '@/lib/auth'
import { findInvite, claimInvite } from '@/lib/invites'
import { clientIp, rateLimit } from '@/lib/rate'
import { MIN_PASSWORD, str } from '@/lib/validate'
import { hashPassword } from '@/lib/password.mjs'

const DEAD = 'Ссылка недействительна или устарела. Попросите администратора создать новую.'

/** Активация профиля по пригласительной ссылке: задаёт пароль, гасит ссылку и входит в кабинет. */
export async function acceptInvite(_: FormState, f: FormData): Promise<FormState> {
  const ip = await clientIp()
  if (!rateLimit(`invite:${ip}`, 10, 3600_000)) return { message: 'Слишком много попыток. Попробуйте позже.' }
  const inv = findInvite(str(f, 'token', 100))
  if (!inv) return { message: DEAD }

  const password = String(f.get('password') ?? ''), e: Record<string, string> = {}
  if (password.length < MIN_PASSWORD) e.password = `Минимум ${MIN_PASSWORD} символов`
  else if (password !== String(f.get('repeat') ?? '')) e.repeat = 'Пароли не совпадают'
  if (f.get('consent') !== 'on') e.consent = 'Нужно согласие на обработку персональных данных'
  if (Object.keys(e).length) return { errors: e }

  const hash = await hashPassword(password)
  if (!claimInvite(inv.id, inv.user_id, hash)) return { message: DEAD }
  await createSession(inv.user_id)
  redirect('/studio')
}
