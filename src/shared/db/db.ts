/**
 * Titik masuk modul database.
 *
 * Di perangkat (Android/iOS) kita memakai @capacitor-community/sqlite.
 * Di web/dev kita memakai sql.js in-memory, bukan jeep-sqlite: jeep-sqlite
 * butuh web component + penyimpanan OPFS/IndexedDB dan setup tambahan yang
 * belum sepadan untuk tahap pengembangan ini. Konsekuensinya data web-dev
 * hilang saat reload; persistensi web bisa menyusul (jeep-sqlite atau ekspor
 * sql.js ke IndexedDB). Lihat README.md di folder ini.
 */
import { Capacitor } from '@capacitor/core'
import type { DbAdapter } from './adapter'
import { createCapacitorAdapter, openCapacitorConnection } from './capacitor-adapter'
import { migrate } from './migrate'
import { MIGRATIONS } from './migrations'
import { createSqlJsAdapter, openSqlJsDb } from './sqljs-adapter'

export type DbBackend = 'auto' | 'capacitor' | 'sqljs'

export interface OpenDatabaseOptions {
  /** Nama database di perangkat. Default 'cashtracker'. */
  database?: string
  /** Pilih mesin; 'auto' = Capacitor bila native, selain itu sql.js. */
  backend?: DbBackend
}

/** Buka database (platform sesuai), jalankan migrasi, balikan adapter siap pakai. */
export async function openDatabase(
  options: OpenDatabaseOptions = {},
): Promise<DbAdapter> {
  const { database = 'cashtracker', backend = 'auto' } = options
  const resolved: Exclude<DbBackend, 'auto'> =
    backend === 'auto'
      ? Capacitor.isNativePlatform()
        ? 'capacitor'
        : 'sqljs'
      : backend

  const adapter =
    resolved === 'capacitor'
      ? createCapacitorAdapter(await openCapacitorConnection(database))
      : createSqlJsAdapter(await openSqlJsDb())

  await migrate(adapter, MIGRATIONS)
  return adapter
}
