'use client'
import Link from 'next/link'
import { useActionState } from 'react'
import { login, register, type FormState } from '@/app/actions'
import { Err, input, label } from './FormParts'

const btn = 'rounded-full border border-white/40 px-8 py-4 text-xs tracking-[.2em] transition-colors hover:border-white hover:bg-white hover:text-[#050608] disabled:opacity-50'
const Check = ({ name, err, children }: { name: string; err?: string; children: React.ReactNode }) => (
  <div>
    <label className="flex cursor-pointer items-start gap-3 text-sm text-white/70">
      <input type="checkbox" name={name} aria-invalid={!!err || undefined} className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer accent-white" />
      <span>{children}</span>
    </label>
    <Err id={`${name}-err`} msg={err} />
  </div>
)

export function LoginForm({ next }: { next?: string }) {
  const [s, action, pending] = useActionState<FormState, FormData>(login, null)
  return (
    <form action={action} className="grid gap-8" noValidate>
      <input type="hidden" name="next" value={next ?? ''} />
      <div>
        <label htmlFor="handle" className={label}>Ник</label>
        <input id="handle" name="handle" autoComplete="username" autoCapitalize="none" spellCheck={false} placeholder="ilya.repin" required defaultValue={s?.values?.handle} className={input} />
      </div>
      <div>
        <label htmlFor="password" className={label}>Пароль</label>
        <input id="password" name="password" type="password" autoComplete="current-password" required className={input} />
      </div>
      {s?.message && <p role="alert" className="text-xs text-[#ff9a9a]">{s.message}</p>}
      <div className="flex flex-wrap items-center gap-6">
        <button type="submit" disabled={pending} className={btn}>{pending ? 'ВХОДИМ…' : 'ВОЙТИ'}</button>
        <Link href={`/register${next ? `?next=${encodeURIComponent(next)}` : ''}`} className="ul text-xs tracking-[.2em] text-white/70">СОЗДАТЬ АККАУНТ</Link>
      </div>
    </form>
  )
}

export function RegisterForm({ next }: { next?: string }) {
  const [s, action, pending] = useActionState<FormState, FormData>(register, null)
  const e = s?.errors ?? {}, v = s?.values ?? {}
  return (
    <form action={action} className="grid gap-8" noValidate>
      <input type="hidden" name="next" value={next ?? ''} />
      <div className="grid gap-8 md:grid-cols-2">
        <div>
          <label htmlFor="name" className={label}>Имя или псевдоним</label>
          <input id="name" name="name" autoComplete="nickname" defaultValue={v.name} className={input} aria-invalid={!!e.name || undefined} />
          <Err id="name-err" msg={e.name} />
        </div>
        <div>
          <label htmlFor="handle" className={label}>Ник в адресе профиля</label>
          <input id="handle" name="handle" autoCapitalize="none" spellCheck={false} placeholder="ilya.repin" defaultValue={v.handle} className={input} aria-invalid={!!e.handle || undefined} />
          <Err id="handle-err" msg={e.handle} />
        </div>
      </div>
      <div>
        <label htmlFor="password" className={label}>Пароль</label>
        <input id="password" name="password" type="password" autoComplete="new-password" className={input} aria-invalid={!!e.password || undefined} />
        <Err id="password-err" msg={e.password} />
      </div>
      <div>
        <label htmlFor="contact" className={label}>Telegram для связи с покупателями</label>
        <p className="-mt-1 mb-2 text-xs text-white/50">Покупатели напишут вам в Telegram. Платформа не берёт оплату: вы договариваетесь с покупателем сами. Контакт видят только вошедшие пользователи.</p>
        <input id="contact" name="contact" placeholder="@username" autoCapitalize="none" spellCheck={false} defaultValue={v.contact} className={input} aria-invalid={!!e.contact || undefined} />
        <Err id="contact-err" msg={e.contact} />
      </div>
      {/* Honeypot: за пределами экрана, для клавиатуры и скринридеров скрыто; заполняют его только боты. */}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden className="absolute -left-[9999px] h-px w-px opacity-0" />
      <Check name="adult" err={e.adult}>Мне есть 18 лет</Check>
      <Check name="consent" err={e.consent}>Согласен(на) на обработку персональных данных и принимаю <Link href="/rules" className="ul text-white">правила платформы</Link></Check>
      {s?.message && <p role="alert" className="text-xs text-[#ff9a9a]">{s.message}</p>}
      <div className="flex flex-wrap items-center gap-6">
        <button type="submit" disabled={pending} className={btn}>{pending ? 'СОЗДАЁМ…' : 'СОЗДАТЬ АККАУНТ'}</button>
        <Link href={`/login${next ? `?next=${encodeURIComponent(next)}` : ''}`} className="ul text-xs tracking-[.2em] text-white/70">УЖЕ ЕСТЬ АККАУНТ</Link>
      </div>
    </form>
  )
}
