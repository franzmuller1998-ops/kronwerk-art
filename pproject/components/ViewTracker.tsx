'use client'
import { useEffect } from 'react'

/** Один запрос на открытие страницы работы; уникальность по зрителю и дню считает сервер. */
export default function ViewTracker({ workId }: { workId: number }) {
  useEffect(() => {
    const t = setTimeout(() => { fetch(`/api/works/${workId}/view`, { method: 'POST', keepalive: true }).catch(() => {}) }, 1500) // «пролистнул за секунду» не считаем
    return () => clearTimeout(t)
  }, [workId])
  return null
}
