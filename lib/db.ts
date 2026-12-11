import Database from 'better-sqlite3'
import fs from 'node:fs'
import path from 'node:path'
import { SCHEMA } from './schema.mjs'
import { migrate } from './migrations.mjs'

export const DATA_DIR = process.env.DATA_DIR ?? path.join(process.cwd(), 'data')
export const UPLOAD_DIR = path.join(DATA_DIR, 'uploads')

const g = globalThis as unknown as { __kwArtDb?: Database.Database }

/** Одно соединение на процесс (в dev переживает hot reload). Открывается лениво, поэтому `next build` БД не трогает. */
export function getDb(): Database.Database {
  if (!g.__kwArtDb) {
    fs.mkdirSync(UPLOAD_DIR, { recursive: true })
    const db = new Database(path.join(DATA_DIR, 'kronwerk-art.db'))
    db.exec(SCHEMA)
    try { migrate(db, { backupDir: path.join(DATA_DIR, 'backups') }) } catch (e) { db.close(); throw e }
    g.__kwArtDb = db
  }
  return g.__kwArtDb
}

/** Календарный день для просмотров и «Топа дня» (по умолчанию московский). */
export const dayKey = (d = new Date()) =>
  new Intl.DateTimeFormat('sv-SE', { timeZone: process.env.SITE_TZ ?? 'Europe/Moscow' }).format(d)
