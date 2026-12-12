'use client'
import Link from 'next/link'
import { useActionState } from 'react'
import type { FormState } from '@/app/actions'
import { acceptInvite } from '@/app/invite/actions'
import { Err, input, label } from './FormParts'

const btn = 'rounded-full border border-white/40 px-8 py-4 text-xs tracking-[.2em] transition-colors hover:border-white hover:bg-white hover:text-[#050608] disabled:opacity-50'

export default function InviteForm({ token }: { token: string }) {
  const [s, action, pending] = useActionState<FormState, FormData>(acceptInvite, null)
  const e = s?.errors ?? {}
  return (
    <form action={action} className="grid gap-8" noValidate>
      <input type="hidden" name="token" value={token} />
      <div>
        <label htmlFor="password" className={label}>Придумайте пароль</label>
        <input id="password" name="password" type="password" autoComplete="new-password" className={input} aria-invalid={!!e.password || undefined} />
        <Err id="password-err" msg={e.password} />
      </div>
      <div>
        <label htmlFor="repeat" className={label}>Повторите пароль</label>
        <input id="repeat" name="repeat" type="password" autoComplete="new-password" className={input} aria-invalid={!!e.repeat || undefined} />
        <Err id="repeat-err" msg={e.repeat} />
      </div>
      <div>
        <label className="flex cursor-pointer items-start gap-3 text-sm text-white/70">
          <input type="checkbox" name="consent" aria-invalid={!!e.consent || undefined} className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer accent-white" />
          <span>Согласен(на) на обработку персональных данных и принимаю <Link href="/rules" className="ul text-white">правила платформы</Link></span>
        </label>
        <Err id="consent-err" msg={e.consent} />
      </div>
      {s?.message && <p role="alert" className="text-xs text-[#ff9a9a]">{s.message}</p>}
      <div><button type="submit" disabled={pending} className={btn}>{pending ? 'СОХРАНЯЕМ…' : 'ВОЙТИ В КАБИНЕТ'}</button></div>
    </form>
  )
}
