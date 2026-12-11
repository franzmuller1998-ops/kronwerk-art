'use client'
import { useActionState, useState } from 'react'
import { createWork, type FormState } from '@/app/actions'
import { STATUS, type Status } from '@/lib/format'
import { Choice, Err, input, label } from './FormParts'
import { MAX_IMAGE_BYTES } from '@/lib/validate'

export default function UploadForm() {
  const [s, action, pending] = useActionState<FormState, FormData>(createWork, null)
  const e = s?.errors ?? {}, v = s?.values ?? {}
  const [status, setStatus] = useState<Status>((v.status as Status) || 'available')
  const [preview, setPreview] = useState<string | null>(null)
  const [tooBig, setTooBig] = useState(false)

  return (
    <form action={action} noValidate className="grid gap-10">
      <div>
        <label htmlFor="image" className={label}>Фото работы</label>
        <p className="-mt-1 mb-3 text-xs text-white/50">JPEG, PNG или WebP до 15 МБ. Мы сожмём фото до ~250 КБ и сохраним в WebP; метаданные (EXIF, геопозиция) удалим.</p>
        <input id="image" name="image" type="file" accept="image/jpeg,image/png,image/webp" aria-invalid={!!e.image || undefined}
          onChange={(ev) => {
            const f = ev.target.files?.[0]
            // Слишком большой файл отсекаем здесь: сервер отвергает тело запроса больше лимита ещё до наших проверок.
            if (f && f.size > MAX_IMAGE_BYTES) { ev.target.value = ''; setPreview(null); setTooBig(true); return }
            setTooBig(false); setPreview(f ? URL.createObjectURL(f) : null)
          }}
          className="block w-full text-sm text-white/70 file:mr-4 file:cursor-pointer file:rounded-full file:border file:border-white/40 file:bg-transparent file:px-5 file:py-2 file:text-xs file:tracking-[.2em] file:text-white hover:file:border-white" />
        <Err id="image-err" msg={tooBig ? `Файл больше ${MAX_IMAGE_BYTES / 1024 / 1024} МБ. Выберите фото поменьше.` : e.image} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {preview && <img src={preview} alt="Предпросмотр" className="mt-6 max-h-72 rounded-2xl border border-white/15" />}
      </div>

      <div>
        <label htmlFor="title" className={label}>Название</label>
        <input id="title" name="title" maxLength={80} defaultValue={v.title} className={input} aria-invalid={!!e.title || undefined} />
        <Err id="title-err" msg={e.title} />
      </div>

      <div>
        <label htmlFor="description" className={label}>Описание</label>
        <textarea id="description" name="description" rows={4} maxLength={1500} defaultValue={v.description} className={`${input} resize-y text-base`} />
      </div>

      <fieldset>
        <legend className={label}>Продажа оригинала</legend>
        <div role="radiogroup" className="flex flex-wrap gap-2">
          {(Object.keys(STATUS) as Status[]).map((k) => <Choice key={k} name="status" value={k} checked={status === k} onChange={() => setStatus(k)}>{STATUS[k]}</Choice>)}
        </div>
        <Err id="status-err" msg={e.status} />
        {status !== 'not_for_sale' && (
          <div className="mt-6 max-w-xs">
            <label htmlFor="price" className={label}>Цена, ₽</label>
            <input id="price" name="price" inputMode="numeric" placeholder="12000" defaultValue={v.price} className={input} aria-invalid={!!e.price || undefined} />
            <Err id="price-err" msg={e.price} />
          </div>
        )}
      </fieldset>

      <div className="grid gap-4">
        <div>
          <label className="flex cursor-pointer items-start gap-3 text-sm text-white/70">
            <input type="checkbox" name="rights" aria-invalid={!!e.rights || undefined} className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer accent-white" />
            <span>Я автор работы или у меня есть права на её публикацию</span>
          </label>
          <Err id="rights-err" msg={e.rights} />
        </div>
      </div>

      {s?.message && <p role="alert" className="text-xs text-[#ff9a9a]">{s.message}</p>}
      <div>
        <button type="submit" disabled={pending} className="rounded-full border border-white/40 px-8 py-4 text-xs tracking-[.2em] transition-colors hover:border-white hover:bg-white hover:text-[#050608] disabled:opacity-50">
          {pending ? 'ЗАГРУЖАЕМ…' : 'ОПУБЛИКОВАТЬ'}
        </button>
      </div>
    </form>
  )
}
