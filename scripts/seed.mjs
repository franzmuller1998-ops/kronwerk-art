// Демо-данные для разработки: node scripts/seed.mjs   (в Docker: docker compose run --rm app node scripts/seed.mjs)
// Работы без фото показываются цветными градиентами. Не запускайте на боевой базе: скрипт откажется, если там уже есть пользователи.
import Database from 'better-sqlite3'
import fs from 'node:fs'
import path from 'node:path'
import { SCHEMA } from '../lib/schema.mjs'
import { migrate } from '../lib/migrations.mjs'
import { hashPassword } from '../lib/password.mjs'

const dir = process.env.DATA_DIR ?? path.join(process.cwd(), 'data')
fs.mkdirSync(path.join(dir, 'uploads'), { recursive: true })
const db = new Database(path.join(dir, 'kronwerk-art.db'))
db.exec(SCHEMA)
migrate(db)
if (db.prepare('SELECT COUNT(*) c FROM users').get().c && !process.argv.includes('--force')) {
  console.log('В базе уже есть пользователи. Добавьте --force, если это точно тестовая база.')
  process.exit(0)
}

const pw = await hashPassword('demo12345')
const users = [['unoluv', 'unoluv'], ['dexie999', 'DEXIE 999'], ['7nx', '7nX'], ['glory', 'GLORY O\u2019VISION'], ['marta', 'Марта Л.']]
const uid = Object.fromEntries(users.map(([h, n]) => [h, db.prepare('INSERT INTO users (email, handle, name, password_hash, contact) VALUES (?,?,?,?,?)').run(`${h}@demo.local`, h, n, pw, `@${h}`).lastInsertRowid]))

// [автор, название, техника, размер, год, статус, цена, лайки, просмотры, ИИ]
const works = [
  ['unoluv', 'Eclipse', 'холст, акрил', '70×90 см', 2026, 'available', 45000, 12400, 245000, 0],
  ['dexie999', 'Afterlife', 'печать, пигментные чернила', '60×80 см', 2026, 'available', 18000, 8700, 180000, 0],
  ['7nx', 'Liquid Form', 'смола, зеркальное покрытие', '40×40×25 см', 2025, 'reserved', 62000, 7100, 142000, 0],
  ['glory', 'Red Lines', 'линогравюра', '50×70 см', 2026, 'available', 9500, 6300, 120000, 0],
  ['marta', 'Тихий город', 'масло, холст', '80×60 см', 2026, 'available', 30000, 5200, 98000, 0],
  ['unoluv', 'Неон после дождя', 'цифровая печать', '50×50 см', 2026, 'not_for_sale', null, 4100, 77000, 1],
  ['dexie999', 'Бетон и небо', 'графит, бумага', '30×40 см', 2025, 'sold', 12000, 3600, 64000, 0],
  ['7nx', 'Волна 04', 'тушь, бумага', '42×59 см', 2026, 'available', 7000, 2900, 51000, 0],
  ['glory', 'Силуэт', 'акрил, холст', '100×70 см', 2026, 'available', 54000, 2400, 43000, 0],
  ['marta', 'Цветы в темноте', 'ч/б фотография, печать', '40×50 см', 2026, 'available', 6500, 1800, 30000, 0],
  ['unoluv', 'Порог', 'смешанная техника', '60×60 см', 2026, 'available', 22000, 900, 12000, 0],
  ['dexie999', 'Фиолетовый коридор', 'цифровая печать', '50×70 см', 2026, 'not_for_sale', null, 600, 9000, 1],
]
const ins = db.prepare(`INSERT INTO works (user_id, title, technique, size, year, status, price, likes_count, views_count, ai_generated, description) VALUES (?,?,?,?,?,?,?,?,?,?,?)`)
for (const [a, t, tech, size, y, st, pr, l, v, ai] of works) ins.run(uid[a], t, tech, size, y, st, pr, l, v, ai, 'Демо-работа. Фото можно добавить через кабинет автора.')
console.log(`Готово: ${users.length} художников и ${works.length} работ. Вход: ник unoluv, пароль demo12345`)
