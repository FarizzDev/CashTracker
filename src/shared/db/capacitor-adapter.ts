import type { SQLiteDBConnection } from '@capacitor-community/sqlite'
import type { DbAdapter, DbParams, DbValue } from './adapter'

/**
 * Muat plugin + pembungkus koneksinya secara dinamis supaya modul ini tidak
 * menyentuh plugin native saat dijalankan di lingkungan non-Capacitor.
 */
async function loadSqliteConnection() {
  const mod = await import('@capacitor-community/sqlite')
  return new mod.SQLiteConnection(mod.CapacitorSQLite)
}

/** Buat & buka koneksi database bernama di penyimpanan perangkat. */
export async function openCapacitorConnection(
  database: string,
): Promise<SQLiteDBConnection> {
  const sqlite = await loadSqliteConnection()
  await sqlite.checkConnectionsConsistency()
  const existing = await sqlite.isConnection(database, false)
  const conn = existing.result
    ? await sqlite.retrieveConnection(database, false)
    : await sqlite.createConnection(database, false, 'no-encryption', 1, false)
  await conn.open()
  await conn.execute('PRAGMA foreign_keys = ON')
  return conn
}

function toValues(params?: DbParams): DbValue[] {
  if (params == null) return []
  if (!Array.isArray(params)) {
    throw new Error('Adapter Capacitor hanya mendukung parameter posisional (array)')
  }
  return [...params]
}

/** Adapter DbAdapter di atas koneksi @capacitor-community/sqlite (perangkat). */
export function createCapacitorAdapter(conn: SQLiteDBConnection): DbAdapter {
  const adapter: DbAdapter = {
    async execute(sql) {
      // transaction=false: plugin default membungkus tiap statement dalam
      // transaksinya sendiri, yang bentrok dengan beginTransaction manual
      // di transaction() (migrasi) -> error di perangkat.
      await conn.execute(sql, false)
    },
    async run(sql, params) {
      const res = await conn.run(sql, toValues(params), false)
      return res.changes?.changes ?? 0
    },
    async query<T = Record<string, DbValue>>(sql, params) {
      const res = await conn.query(sql, toValues(params))
      return (res.values ?? []) as T[]
    },
    async transaction(work) {
      await conn.beginTransaction()
      try {
        const out = await work(adapter)
        await conn.commitTransaction()
        return out
      } catch (err) {
        await conn.rollbackTransaction()
        throw err
      }
    },
    async close() {
      await conn.close()
    },
  }
  return adapter
}
