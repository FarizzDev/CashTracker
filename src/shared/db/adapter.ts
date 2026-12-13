/** Nilai yang bisa disimpan/dibaca dari SQLite. */
export type DbValue = string | number | Uint8Array | null

/** Parameter posisional (array untuk `?`) atau bernama (object untuk `:nama`). */
export type DbParams = DbValue[] | Record<string, DbValue>

/**
 * Antarmuka kecil di atas mesin SQLite supaya kode yang sama berjalan di
 * perangkat (via @capacitor-community/sqlite) maupun di unit test
 * (via sql.js in-memory). Semua method async agar selaras dengan plugin Capacitor.
 */
export interface DbAdapter {
  /** Jalankan satu atau lebih pernyataan tanpa parameter (DDL, seed, dll). */
  execute(sql: string): Promise<void>
  /** Jalankan satu pernyataan berparameter; balikan jumlah baris yang berubah. */
  run(sql: string, params?: DbParams): Promise<number>
  /** Query berparameter; balikan baris sebagai object per baris. */
  query<T = Record<string, DbValue>>(sql: string, params?: DbParams): Promise<T[]>
  /**
   * Bungkus pekerjaan dalam satu transaksi; bila melempar, semua perubahan
   * di dalamnya di-rollback lalu error diteruskan.
   */
  transaction<T>(work: (adapter: DbAdapter) => Promise<T>): Promise<T>
  /** Tutup koneksi/database. */
  close(): Promise<void>
}
