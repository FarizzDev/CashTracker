import initSqlJs from 'sql.js'
import type { BindParams, Database, SqlJsStatic } from 'sql.js'
import type { DbAdapter, DbParams, DbValue } from './adapter'

let sqlJsInit: Promise<SqlJsStatic> | null = null

/** Muat (sekali saja) wasm sql.js untuk seluruh proses. */
export function loadSqlJs(): Promise<SqlJsStatic> {
  sqlJsInit ??= initSqlJs()
  return sqlJsInit
}

/** Buka database sql.js baru yang sepenuhnya in-memory (FK ditegakkan). */
export async function openSqlJsDb(): Promise<Database> {
  const SQL = await loadSqlJs()
  const db = new SQL.Database()
  db.run('PRAGMA foreign_keys = ON')
  return db
}

function toBindParams(params?: DbParams): BindParams {
  if (params == null) return null
  return Array.isArray(params) ? [...params] : { ...params }
}

/**
 * Adapter DbAdapter di atas instance sql.js. Dipakai untuk unit test
 * (in-memory) dan fallback pengembangan web; lihat README.md di folder ini.
 */
export function createSqlJsAdapter(db: Database): DbAdapter {
  const adapter: DbAdapter = {
    async execute(sql) {
      db.run(sql)
    },
    async run(sql, params) {
      db.run(sql, toBindParams(params))
      return db.getRowsModified()
    },
    async query<T = Record<string, DbValue>>(sql, params) {
      const stmt = db.prepare(sql)
      try {
        if (params != null) stmt.bind(toBindParams(params))
        const rows: T[] = []
        while (stmt.step()) rows.push(stmt.getAsObject() as unknown as T)
        return rows
      } finally {
        stmt.free()
      }
    },
    async transaction(work) {
      db.run('BEGIN')
      try {
        const out = await work(adapter)
        db.run('COMMIT')
        return out
      } catch (err) {
        db.run('ROLLBACK')
        throw err
      }
    },
    async close() {
      db.close()
    },
  }
  return adapter
}
