import Database from 'better-sqlite3'
import { mkdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'

let db: Database.Database | null = null

export function getDb() {
  if (db) return db

  const databasePath = process.env.DATABASE_PATH || './data/ielts.sqlite'
  mkdirSync(dirname(databasePath), { recursive: true })

  db = new Database(databasePath)
  db.pragma('journal_mode = WAL')
  db.pragma('foreign_keys = ON')

  const schema = readFileSync(join(process.cwd(), 'modules/shared/db/schema.sql'), 'utf8')
  db.exec(schema)

  return db
}
