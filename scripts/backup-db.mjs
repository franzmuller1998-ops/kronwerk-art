// Согласованная резервная копия БД через backup API SQLite (учитывает WAL, в отличие от копирования одного .db).
// node scripts/backup-db.mjs [путь/к/копии.db]   (по умолчанию data/backups/kronwerk-art-<время>.db)
import Database from 'better-sqlite3'
import fs from 'node:fs'
import path from 'node:path'

const dir = process.env.DATA_DIR ?? path.join(process.cwd(), 'data')
const src = path.join(dir, 'kronwerk-art.db')
if (!fs.existsSync(src)) { console.error(`База не найдена: ${src} (проверьте DATA_DIR)`); process.exit(1) }
const out = path.resolve(process.argv[2] ?? path.join(dir, 'backups', `kronwerk-art-${new Date().toISOString().replace(/[:.]/g, '-')}.db`))
if (fs.existsSync(out)) { console.error(`Файл уже существует: ${out}`); process.exit(1) }
fs.mkdirSync(path.dirname(out), { recursive: true })

const db = new Database(src, { fileMustExist: true })
const tables = db.prepare(`SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name`).all().map((r) => r.name)
const count = (d, t) => d.prepare(`SELECT COUNT(*) c FROM "${t}"`).get().c

await db.backup(out)

// Проверяем копию: целостность и число строк в каждой таблице.
const bak = new Database(out, { fileMustExist: true })
const integrity = bak.pragma('integrity_check', { simple: true })
let bad = integrity !== 'ok'
console.log(`integrity_check: ${integrity}`)
for (const t of tables) {
  const a = count(db, t), b = count(bak, t)
  if (a !== b && (t === 'users' || t === 'works')) bad = true
  console.log(`${t}: ${a} → ${b}${a === b ? '' : '  (расходится; если сайт работал во время копирования, для likes/views/sessions/top_daily это допустимо)'}`)
}
bak.pragma('journal_mode = DELETE') // копия станет одним самодостаточным файлом без -wal/-shm
bak.close(); db.close()
if (bad) { console.error('Копия НЕ прошла проверку, не используйте её.'); process.exit(1) }
console.log(`Готово: ${out}`)
