'use client'
import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { compact } from '@/lib/format'

export default function LikeButton({ workId, initialLiked, initialLikes, signedIn }: { workId: number; initialLiked: boolean; initialLikes: number; signedIn: boolean }) {
  const [liked, setLiked] = useState(initialLiked)
  const [likes, setLikes] = useState(initialLikes)
  const [, start] = useTransition()
  const router = useRouter()

  const toggle = () => {
    if (!signedIn) { router.push(`/login?next=/works/${workId}`); return }
    const prev = { liked, likes }
    setLiked(!liked); setLikes(likes + (liked ? -1 : 1)) // оптимистично
    start(async () => {
      try {
        const res = await fetch(`/api/works/${workId}/like`, { method: 'POST' })
        if (!res.ok) throw new Error()
        const d = await res.json()
        setLiked(d.liked); setLikes(d.likes)
      } catch { setLiked(prev.liked); setLikes(prev.likes) }
    })
  }
  return (
    <button type="button" onClick={toggle} aria-pressed={liked} aria-label={liked ? 'Убрать лайк' : 'Поставить лайк'}
      className={`flex items-center gap-2 rounded-full border px-5 py-2.5 text-sm transition-colors ${liked ? 'border-white bg-white text-[#050608]' : 'border-white/40 hover:border-white'}`}>
      <svg aria-hidden viewBox="0 0 24 24" fill={liked ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.6" className="h-4 w-4"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" /></svg>
      {compact(likes)}
    </button>
  )
}
