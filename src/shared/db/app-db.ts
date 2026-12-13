import type { DbAdapter } from './adapter'
import { openDatabase } from './db'

/**
 * Satu koneksi database untuk seluruh aplikasi.
 *
 * Semua layar WAJIB mengambil database dari sini, bukan memanggil
 * openDatabase() sendiri: di web/dev backend-nya sql.js in-memory, jadi
 * koneksi kedua berarti database kosong yang berbeda; di perangkat koneksi
 * ganda ke file yang sama juga tidak perlu. Promise-nya di-cache supaya
 * pemanggil bersamaan berbagi satu proses buka + migrasi yang sama.
 */
let appDb: Promise<DbAdapter> | null = null

export function getAppDb(): Promise<DbAdapter> {
  appDb ??= openDatabase().catch((error: unknown) => {
    // Gagal membuka tidak boleh mengunci aplikasi selamanya: kosongkan
    // cache agar panggilan berikutnya mencoba lagi dari awal.
    appDb = null
    throw error
  })
  return appDb
}
