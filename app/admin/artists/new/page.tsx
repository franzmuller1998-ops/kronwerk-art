import Link from 'next/link'
import type { Metadata } from 'next'
import ArtistForm from '@/components/admin/ArtistForm'
import { requireAdmin } from '@/lib/admin'

export const metadata: Metadata = { title: 'Новый профиль: админ-панель' }

export default async function NewArtist() {
  await requireAdmin()
  return (
    <>
      <Link href="/admin/artists" className="ul text-xs tracking-[.2em] text-white/60 hover:text-white">← К СПИСКУ</Link>
      <h1 className="font-display mt-6 text-3xl tracking-tight md:text-4xl">Новый профиль художника</h1>
      <p className="mt-3 max-w-xl text-sm text-white/50">Профиль создаётся без пароля. После создания вы сделаете одноразовую пригласительную ссылку и отправите её художнику сами.</p>
      <div className="mt-8 max-w-xl"><ArtistForm mode="create" a={{ name: '', handle: '', contact: '', bio: '' }} /></div>
    </>
  )
}
