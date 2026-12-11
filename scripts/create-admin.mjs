// Единственный способ создать администратора (публичной регистрации админа нет). Запускать на сервере:
//   node scripts/create-admin.mjs <ник>
// Пароль (минимум 12 символов): скрытый ввод в терминале или переменная ADMIN_PASSWORD (если терминала нет).
// Если ник уже существует, он становится админом, ему ставится НОВЫЙ пароль, а старые сессии завершаются.
// Если админ уже есть и это другой ник, скрипт откажется (админ может быть только один).
import Database from 'better-sqlite3'
import fs from 'node:fs'
import path from 'node:path'
import { SCHEMA } from '../lib/schema.mjs'
import { migrate } from '../lib/migrations.mjs'
import { hashPassword } from '../lib/password.mjs'

const HANDLE_RE = /^[a-z0-9][a-z0-9._-]{1,22}[a-z0-9_-]$/i // как в lib/validate.ts
const MIN_PASSWORD = 12
const die = (m) => { console.error(m); process.exit(1) }

const dir = process.env.DATA_DIR ?? path.join(process.cwd(), 'data')
const file = path.join(dir, 'kronwerk-art.db')
const handle = String(process.argv[2] ?? '').trim().replace(/^@/, '').toLowerCase()
if (!HANDLE_RE.test(handle)) die('Использование: node scripts/create-admin.mjs <ник>   (3–24 символа: латиница, цифры, . _ -)')
if (!fs.existsSync(file)) die(`База не найдена: ${file} (проверьте DATA_DIR)`)

function askHidden(prompt) {
  return new Promise((resolve) => {
    const stdin = process.stdin
    process.stdout.write(prompt)
    stdin.setRawMode(true); stdin.resume(); stdin.setEncoding('utf8')
    let buf = ''
    const onData = (chunk) => {
      for (const c of chunk) {
        if (c === '\r' || c === '\n' || c === '\u0004') { stdin.setRawMode(false); stdin.pause(); stdin.off('data', onData); process.stdout.write('\n'); return resolve(buf) }
        if (c === '\u0003') { process.stdout.write('\n'); process.exit(130) }
        if (c === '\u007f' || c === '\b') buf = buf.slice(0, -1)
        else buf += c
      }
    }
    stdin.on('data', onData)
  })
}

let password = process.env.ADMIN_PASSWORD ?? ''
if (!password) {
  if (!process.stdin.isTTY) die('Нет терминала: передайте пароль в ADMIN_PASSWORD или запустите с -it.')
  password = await askHidden('Пароль администратора: ')
  if (password !== (await askHidden('Повторите пароль: '))) die('Пароли не совпали.')
}
if (password.length < MIN_PASSWORD) die(`Пароль слишком короткий: минимум ${MIN_PASSWORD} символов.`)

const db = new Database(file, { fileMustExist: true })
db.exec(SCHEMA)
migrate(db, { backupDir: path.join(dir, 'backups') })

const admin = db.prepare(`SELECT handle FROM users WHERE role = 'admin'`).get()
if (admin && String(admin.handle).toLowerCase() !== handle) die(`Администратор уже есть (@${admin.handle}). Администратор может быть только один.`)

const hash = await hashPassword(password)
const existing = db.prepare('SELECT id FROM users WHERE handle = ?').get(handle)
db.transaction(() => {
  if (existing) {
    db.prepare(`UPDATE users SET role = 'admin', password_hash = ?, banned_at = NULL WHERE id = ?`).run(hash, existing.id)
    db.prepare('DELETE FROM sessions WHERE user_id = ?').run(existing.id)
  } else {
    db.prepare(`INSERT INTO users (email, handle, name, password_hash, contact, role) VALUES (?,?,?,?,?,'admin')`)
      .run(`${handle}@users.invalid`, handle, 'KRONWERK Admin', hash, '')
  }
}).immediate()
db.close()
console.log(existing ? `@${handle}: назначен администратором, пароль заменён, прежние сессии завершены.` : `@${handle}: администратор создан.`)
