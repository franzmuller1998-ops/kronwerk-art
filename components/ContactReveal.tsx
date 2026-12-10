'use client'
import { useState } from 'react'

/** Контакт автора показывается только после клика и только вошедшим: так его не собирают парсерами. */
export default function ContactReveal({ contact, signedIn, workId }: { contact: string | null; signedIn: boolean; workId: number }) {
  const [open, setOpen] = useState(false)
  if (!signedIn) {
    return <a href={`/login?next=/works/${workId}`} className="inline-block rounded-full border border-white/70 px-7 py-2.5 text-sm transition-colors hover:border-white hover:bg-white hover:text-[#050608]">Войдите, чтобы связаться с автором</a>
  }
  const link = contact?.startsWith('@') ? `https://t.me/${contact.slice(1)}` : contact?.includes('@') ? `mailto:${contact}` : null
  return open ? (
    <p role="status" className="text-lg">{link ? <a href={link} className="ul" target="_blank" rel="noopener noreferrer">{contact}</a> : contact}</p>
  ) : (
    <button type="button" onClick={() => setOpen(true)} className="rounded-full border border-[#8515F1] bg-[#8515F1] px-7 py-2.5 text-sm text-white transition-opacity hover:opacity-90">Связаться с автором</button>
  )
}
