import type Database from 'better-sqlite3'
export function migrate(db: Database.Database, opts?: { backupDir?: string }): void
