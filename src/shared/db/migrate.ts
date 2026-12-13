import type { DbAdapter } from './adapter'

/** Satu migrasi bernomor, dijalankan berurutan di dalam transaksi. */
export interface Migration {
  version: number
  /** Harus unik & naik, tanpa celah semantik untuk urutan eksekusi. */
  name: string
  /** Pernyataan SQL dijalankan berurutan dalam satu transaksi. */
  statements: readonly string[]
}

const CREATE_SCHEMA_VERSION = `CREATE TABLE IF NOT EXISTS schema_version (
  version INTEGER PRIMARY KEY NOT NULL,
  applied_at TEXT NOT NULL
);`

async function readVersion(adapter: DbAdapter): Promise<number> {
  const rows = await adapter.query<{ version: number }>(
    'SELECT COALESCE(MAX(version), 0) AS version FROM schema_version',
  )
  return rows[0]?.version ?? 0
}

async function applyMigration(
  adapter: DbAdapter,
  migration: Migration,
): Promise<void> {
  await adapter.transaction(async (tx) => {
    for (const statement of migration.statements) {
      await tx.execute(statement)
    }
    await tx.run(
      'INSERT INTO schema_version (version, applied_at) VALUES (?, ?)',
      [migration.version, new Date().toISOString()],
    )
  })
}

/**
 * Jalankan semua migrasi yang versinya di atas versi skema saat ini.
 * - Berurutan di dalam transaksi; gagal => rollback, versi tidak naik.
 * - Idempoten: dijalankan ulang tanpa perubahan (statement database sudah
 *   memakai IF NOT EXISTS dan versi lama dilewati).
 * Mengembalikan versi skema akhir.
 */
export async function migrate(
  adapter: DbAdapter,
  migrations: readonly Migration[],
): Promise<number> {
  for (let i = 1; i < migrations.length; i++) {
    const prev = migrations[i - 1]
    const curr = migrations[i]
    if (curr.version <= prev.version) {
      throw new Error(
        `Migrasi tidak berurutan: versi ${prev.version} lalu ${curr.version}`,
      )
    }
  }

  await adapter.execute(CREATE_SCHEMA_VERSION)
  const current = await readVersion(adapter)

  for (const migration of migrations) {
    if (migration.version > current) {
      await applyMigration(adapter, migration)
    }
  }

  return readVersion(adapter)
}
