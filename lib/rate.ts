import { headers } from 'next/headers'

const hits = new Map<string, number[]>()

/** Простой лимитер в памяти процесса. Для нескольких инстансов переедет в Redis. */
export function rateLimit(key: string, limit: number, windowMs: number) {
  const now = Date.now()
  const arr = (hits.get(key) ?? []).filter((t) => now - t < windowMs)
  if (arr.length >= limit) { hits.set(key, arr); return false }
  arr.push(now)
  hits.set(key, arr)
  if (hits.size > 5000) for (const [k, v] of hits) if (!v.some((t) => now - t < windowMs)) hits.delete(k)
  return true
}

/** IP клиента. За reverse proxy он должен выставлять X-Forwarded-For. */
export async function clientIp() {
  const h = await headers()
  return h.get('x-forwarded-for')?.split(',')[0]?.trim() || h.get('x-real-ip') || 'local'
}
