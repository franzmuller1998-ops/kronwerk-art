'use client'
import { useEffect, useRef } from 'react'
import { registerFlow } from '@/lib/flowRenderer'

export const PALETTES = {
  hero: ['#1d4dff', '#8a3cff', '#ff3cc8', '#ff8a1f'],
  art: ['#5a22ff', '#9b3cff', '#ff5a1f', '#ff8a1f'],
  about: ['#1d4dff', '#00d5ff', '#ff8a1f', '#7a3cff'],
  contact: ['#7a3cff', '#ff3cc8', '#ff8a1f', '#1d4dff'],
  // Тёплая палитра главного фото (main_theme): красно-коричневый, терракота, янтарь, песочный.
  warm: ['#a24d32', '#b85a26', '#e0902f', '#d19c71'],
  // Приглушённая сепия, снятая с главного фото (основные цвета кадра #563925, #714429, #a8734c, #c1885a),
  // чуть осветлённая: шейдер сильно затемняет цвета, и без этого фон получается почти чёрным. Для меню и переходов.
  photo: ['#7a4429', '#a8734c', '#c1885a', '#e2bf98'],
}
type Props = { variant?: 'hero' | 'page'; palette?: keyof typeof PALETTES; colors?: string[]; speed?: number; intensity?: number; vignette?: number; fps?: number; className?: string }

// Normalises #rgb / #rrggbb(aa); anything else falls back to the page background instead of NaN uniforms.
const hex = (h: string) => {
  const s = h.replace('#', '')
  const full = s.length === 3 ? s.split('').map((c) => c + c).join('') : s.slice(0, 6)
  return /^[0-9a-f]{6}$/i.test(full) ? `#${full}` : '#050608'
}
const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
// The shader takes exactly 4 colours.
const four = (c: string[]) => [0, 1, 2, 3].map((i) => (c.length ? c[i % c.length] : '#050608'))

/**
 * Animated colour field. Drawn by the shared renderer (lib/flowRenderer.ts); the CSS gradient on the
 * wrapper is what shows with prefers-reduced-motion, on weak/software-GL devices, and before the first frame.
 */
export default function ColorFlow({ variant = 'page', palette = 'hero', colors, speed = 0.3, intensity = 1, vignette = 1, fps, className = '' }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  const c = four(colors ?? PALETTES[palette]).map(hex)
  // vignette scales the dark centre behind page titles (1 = default size, >1 = larger).
  const target = useRef<number[]>([])
  target.current = c.flatMap(rgb)
  const opts = useRef({ speed, intensity, vignette })
  opts.current = { speed, intensity, vignette }
  // Colours ease toward the target on every drawn frame (time constant ~0.5 s), so a palette change
  // (e.g. hovering a menu item) glides instead of switching instantly.
  const current = useRef<number[] | null>(null)
  const lastTick = useRef(0)
  const params = useRef(() => {
    const now = performance.now()
    const dt = Math.min(0.1, Math.max(0, (now - lastTick.current) / 1000))
    lastTick.current = now
    const t = target.current
    const cur = current.current ?? (current.current = t.slice())
    const k = 1 - Math.exp(-dt / 0.5)
    for (let i = 0; i < cur.length; i++) cur[i] += (t[i] - cur[i]) * k
    return { rgb: cur, ...opts.current }
  }).current

  useEffect(() => {
    const cv = document.createElement('canvas')
    cv.className = `block h-full w-full ${variant === 'hero' ? 'scale-105' : ''}`
    cv.style.opacity = '0' // gradient stays visible until the first frame lands
    ref.current!.appendChild(cv)
    const unregister = registerFlow({ canvas: cv, params, fps, onDisable: () => cv.remove() })
    if (!unregister) { cv.remove(); return }
    return () => { unregister(); cv.remove() }
  }, [variant, fps])

  return (
    // CSS-градиент (.kflow в globals.css) берёт цвета из переменных --kf0..3, которые плавно анимируются через @property.
    <div ref={ref} className={`kflow overflow-hidden bg-[#050608] ${className}`} aria-hidden
      style={{ ['--kf0' as string]: c[0], ['--kf1' as string]: c[1], ['--kf2' as string]: c[2], ['--kf3' as string]: c[3] }} />
  )
}
