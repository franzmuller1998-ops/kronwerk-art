// Миграции БД. Идемпотентны: безопасно запускать повторно, ничего не удаляют (только ADD COLUMN / CREATE ... IF NOT EXISTS).
// Версия хранится в PRAGMA user_version. Чтобы добавить миграцию, допишите функцию в конец MIGRATIONS.
import fs from 'node:fs'
import path from 'node:path'

const hasCol = (db, table, col) => db.prepare(`PRAGMA table_info(${table})`).all().some((c) => c.name === col)

const MIGRATIONS = [
  // 1: роли, блокировка, публикация работ
  (db) => {
    if (!hasCol(db, 'users', 'role')) db.exec(`ALTER TABLE users ADD COLUMN role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user','admin'))`)
    if (!hasCol(db, 'users', 'banned_at')) db.exec(`ALTER TABLE users ADD COLUMN banned_at INTEGER`)
    // Публикация не зависит от works.status (статус продажи).
    if (!hasCol(db, 'works', 'publication')) db.exec(`ALTER TABLE works ADD COLUMN publication TEXT NOT NULL DEFAULT 'published' CHECK (publication IN ('published','hidden'))`)
    // Администратор может быть только один: на уровне БД.
    db.exec(`CREATE UNIQUE INDEX IF NOT EXISTS users_one_admin ON users(role) WHERE role = 'admin'`)
    db.exec(`CREATE INDEX IF NOT EXISTS works_publication ON works(publication, created_at DESC)`)
  },
  // 2: пригласительные ссылки художникам. В базе только sha256-хеш токена; ссылка одноразовая и с сроком действия.
  (db) => {
    db.exec(`CREATE TABLE IF NOT EXISTS invites (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      token_hash TEXT NOT NULL UNIQUE,
      expires_at INTEGER NOT NULL,
      used_at    INTEGER,
      created_at INTEGER NOT NULL DEFAULT (unixepoch())
    )`)
    db.exec(`CREATE INDEX IF NOT EXISTS invites_user ON invites(user_id)`)
  },
]

const COUNT_TABLES = ['users', 'sessions', 'works', 'likes', 'views', 'top_daily']
const counts = (db) => Object.fromEntries(COUNT_TABLES.map((t) => [t, db.prepare(`SELECT COUNT(*) c FROM ${t}`).get().c]))

/**
 * Применяет недостающие миграции. Если есть что применять и в базе уже есть пользователи, сначала делает копию
 * (VACUUM INTO: согласованная копия с учётом WAL). Сами миграции идут одной транзакцией и откатываются,
 * если изменилось число строк в любой таблице.
 */
export function migrate(db, { backupDir } = {}) {
  const version = () => db.pragma('user_version', { simple: true })
  if (version() >= MIGRATIONS.length) return

  if (backupDir && db.prepare('SELECT COUNT(*) c FROM users').get().c > 0) {
    fs.mkdirSync(backupDir, { recursive: true })
    const file = path.join(backupDir, `pre-migration-v${version()}-${new Date().toISOString().replace(/[:.]/g, '-')}.db`)
    db.exec(`VACUUM INTO '${file.replace(/'/g, "''")}'`)
  }

  db.transaction(() => {
    const before = counts(db)
    for (let v = version(); v < MIGRATIONS.length; v++) {
      MIGRATIONS[v](db)
      db.pragma(`user_version = ${v + 1}`)
    }
    const after = counts(db)
    for (const t of COUNT_TABLES) if (before[t] !== after[t]) throw new Error(`Миграция изменила число строк в ${t}: ${before[t]} → ${after[t]}`)
  }).immediate()
}
