import fs from 'node:fs/promises'
import path from 'node:path'
import { UPLOAD_DIR } from '@/lib/db'

export const dynamic = 'force-dynamic'

/** Отдаёт загруженные изображения из тома /data. Имя проверяется строго: обойти каталог нельзя. */
export async function GET(_: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params
  if (!/^[a-f0-9]{24}(-t)?\.webp$/.test(name)) return new Response('Not found', { status: 404 })
  try {
    const buf = await fs.readFile(path.join(UPLOAD_DIR, name))
    return new Response(new Uint8Array(buf), { headers: { 'Content-Type': 'image/webp', 'Cache-Control': 'public, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff' } })
  } catch {
    return new Response('Not found', { status: 404 })
  }
}
