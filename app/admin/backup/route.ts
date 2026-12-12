import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import Database from 'better-sqlite3'
import { getAdmin } from '@/lib/admin'
import { getDb, UPLOAD_DIR } from '@/lib/db'
import { MAX_ZIP_ENTRIES, zipStream, type ZipEntry } from '@/lib/zip'

export const dynamic = 'force-dynamic'

const IMG = /^[a-f0-9]{24}(-t)?\.webp$/ // как в /uploads/[name]

/** Резервная копия: ZIP с согласованным снимком БД (backup API SQLite, учитывает WAL) и всеми изображениями. Только админ. */
export async function GET() {
  // Проверка на сервере: layout для route handlers не действует.
  if (!(await getAdmin())) return new Response('Not found', { status: 404 })

  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'kw-backup-'))
  try {
    const dbFile = path.join(tmp, 'kronwerk-art.db')
    await getDb().backup(dbFile)
    const snap = new Database(dbFile, { fileMustExist: true })
    snap.pragma('journal_mode = DELETE') // снимок станет одним самодостаточным файлом
    const count = (t: string) => (snap.prepare(`SELECT COUNT(*) c FROM ${t}`).get() as { c: number }).c
    const users = count('users'), works = count('works')
    snap.close()
    const dbData = await fs.readFile(dbFile)

    const names = (await fs.readdir(UPLOAD_DIR)).filter((n) => IMG.test(n)).sort()
    if (names.length + 2 > MAX_ZIP_ENTRIES) return new Response('Слишком много файлов для одного архива', { status: 507 })

    const now = new Date()
    const info = [
      'KRONWERK Art: резервная копия',
      `Создана (UTC): ${now.toISOString()}`,
      `Пользователей: ${users}, работ: ${works}, файлов изображений: ${names.length}`,
      '',
      'Восстановление: остановить сайт, положить kronwerk-art.db и папку uploads в каталог данных (DATA_DIR),',
      'удалить рядом лежащие kronwerk-art.db-wal и kronwerk-art.db-shm, запустить сайт.',
      'Внимание: в базе есть email-адреса и хеши паролей. Храните архив в закрытом месте.',
      '',
    ].join('\n')

    const entries: ZipEntry[] = [
      { name: 'backup-info.txt', load: async () => Buffer.from(info, 'utf8') },
      { name: 'kronwerk-art.db', load: async () => dbData },
      ...names.map((n) => ({ name: `uploads/${n}`, load: () => fs.readFile(path.join(UPLOAD_DIR, n)).catch(() => null) })),
    ]
    const stamp = now.toISOString().slice(0, 16).replace(/[:T]/g, '-')
    return new Response(zipStream(entries, now), {
      headers: {
        'Content-Type': 'application/zip',
        'Content-Disposition': `attachment; filename="kronwerk-backup-${stamp}.zip"`,
        'Cache-Control': 'no-store',
      },
    })
  } finally {
    await fs.rm(tmp, { recursive: true, force: true })
  }
}
