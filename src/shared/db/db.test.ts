import { afterEach, describe, expect, it } from 'vitest'
import type { DbAdapter } from './adapter'
import { rowToCategory, type CategoryRow } from './mappers'
import { migrate, type Migration } from './migrate'
import { MIGRATIONS } from './migrations'
import { createSqlJsAdapter, openSqlJsDb } from './sqljs-adapter'

let db: DbAdapter | null = null

afterEach(async () => {
  await db?.close()
  db = null
})

async function rawDb(): Promise<DbAdapter> {
  const adapter = createSqlJsAdapter(await openSqlJsDb())
  db = adapter
  return adapter
}

async function migratedDb(
  migrations: readonly Migration[] = MIGRATIONS,
): Promise<DbAdapter> {
  const adapter = await rawDb()
  await migrate(adapter, migrations)
  return adapter
}

async function schemaVersion(adapter: DbAdapter): Promise<number> {
  const rows = await adapter.query<{ version: number }>(
    'SELECT COALESCE(MAX(version), 0) AS version FROM schema_version',
  )
  return rows[0]?.version ?? 0
}

async function countCategories(adapter: DbAdapter): Promise<number> {
  const rows = await adapter.query<{ n: number }>(
    'SELECT COUNT(*) AS n FROM categories',
  )
  return rows[0]?.n ?? 0
}

async function insertCategory(adapter: DbAdapter, id: string, name: string) {
  return adapter.run(
    `INSERT INTO categories (id, name, type, is_default, archived, created_at, updated_at)
     VALUES (?, ?, 'keluar', 0, 0, '2026-12-13T00:00:00.000Z', '2026-12-13T00:00:00.000Z')`,
    [id, name],
  )
}

async function insertBudget(
  adapter: DbAdapter,
  id: string,
  categoryId: string,
) {
  return adapter.run(
    `INSERT INTO budgets (id, month, category_id, amount_idr, created_at, updated_at)
     VALUES (?, '2026-12', ?, 100000, '2026-12-13T00:00:00.000Z', '2026-12-13T00:00:00.000Z')`,
    [id, categoryId],
  )
}

describe('migration runner', () => {
  it('applies all migrations once on a fresh database', async () => {
    const adapter = await migratedDb()

    expect(await schemaVersion(adapter)).toBe(1)
    const rows = await adapter.query<{ n: number }>(
      'SELECT COUNT(*) AS n FROM schema_version',
    )
    expect(rows[0]?.n).toBe(MIGRATIONS.length)
  })

  it('is idempotent: re-running preserves data and does not re-seed', async () => {
    const adapter = await migratedDb()
    expect(await insertCategory(adapter, 'custom-1', 'Kopi')).toBe(1)

    await migrate(adapter, MIGRATIONS)

    expect(await schemaVersion(adapter)).toBe(1)
    expect(await countCategories(adapter)).toBe(11) // 10 seed + 1 manual
    const rows = await adapter.query<{ name: string }>(
      "SELECT name FROM categories WHERE id = 'custom-1'",
    )
    expect(rows).toEqual([{ name: 'Kopi' }])
  })

  it('rolls back a failed migration and leaves the version unchanged', async () => {
    const adapter = await migratedDb()
    const broken: Migration[] = [
      ...MIGRATIONS,
      {
        version: 2,
        name: 'broken',
        statements: [
          'CREATE TABLE should_rollback (id TEXT PRIMARY KEY);',
          "INSERT INTO should_rollback (id) VALUES ('a');",
          'INSERT INTO tabel_tidak_ada (id) VALUES (1);',
        ],
      },
    ]

    await expect(migrate(adapter, broken)).rejects.toThrow()

    expect(await schemaVersion(adapter)).toBe(1)
    const tables = await adapter.query<{ name: string }>(
      "SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'should_rollback'",
    )
    expect(tables).toEqual([])
  })

  it('rejects migrations that are not strictly increasing', async () => {
    const adapter = await rawDb()
    const outOfOrder: Migration[] = [
      { version: 2, name: 'kedua', statements: [] },
      { version: 1, name: 'pertama', statements: [] },
    ]
    await expect(migrate(adapter, outOfOrder)).rejects.toThrow(/tidak berurutan/)
  })
})

describe('migration 001 schema', () => {
  it('creates categories, transactions, and budgets with the expected columns', async () => {
    const adapter = await migratedDb()
    const expected: Record<string, string[]> = {
      categories: [
        'id',
        'name',
        'type',
        'icon',
        'is_default',
        'archived',
        'created_at',
        'updated_at',
      ],
      transactions: [
        'id',
        'type',
        'amount_idr',
        'category_id',
        'date',
        'note',
        'created_at',
        'updated_at',
      ],
      budgets: [
        'id',
        'month',
        'category_id',
        'amount_idr',
        'created_at',
        'updated_at',
      ],
    }

    for (const [table, columns] of Object.entries(expected)) {
      const rows = await adapter.query<{ name: string }>(
        `SELECT name FROM pragma_table_info('${table}') ORDER BY cid`,
      )
      expect(rows.map((r) => r.name), table).toEqual(columns)
    }

    // Uang wajib INTEGER, bukan REAL/TEXT (tanpa desimal).
    for (const table of ['transactions', 'budgets']) {
      const rows = await adapter.query<{ type: string }>(
        `SELECT type FROM pragma_table_info('${table}') WHERE name = 'amount_idr'`,
      )
      expect(rows[0]?.type, table).toBe('INTEGER')
    }
  })

  it('creates indexes on transactions(date) and transactions(category_id)', async () => {
    const adapter = await migratedDb()
    const rows = await adapter.query<{ name: string }>(
      "SELECT name FROM sqlite_master WHERE type = 'index' AND tbl_name = 'transactions' AND sql IS NOT NULL ORDER BY name",
    )
    expect(rows.map((r) => r.name)).toEqual([
      'idx_transactions_category_id',
      'idx_transactions_date',
    ])
  })

  it('seeds 10 default categories: 7 keluar and 3 masuk', async () => {
    const adapter = await migratedDb()
    const rows = await adapter.query<CategoryRow>(
      'SELECT * FROM categories ORDER BY type, name',
    )
    const categories = rows.map(rowToCategory)

    expect(categories).toHaveLength(10)
    expect(
      categories.filter((c) => c.type === 'keluar').map((c) => c.name).sort(),
    ).toEqual([
      'Belanja',
      'Hiburan',
      'Kesehatan',
      'Lainnya',
      'Makan',
      'Tagihan',
      'Transport',
    ])
    expect(
      categories.filter((c) => c.type === 'masuk').map((c) => c.name).sort(),
    ).toEqual(['Bonus', 'Gaji', 'Lainnya'])

    for (const category of categories) {
      expect(category.isDefault).toBe(true)
      expect(category.archived).toBe(false)
      expect(category.icon).not.toBeNull()
      expect(category.id).toMatch(/^[0-9a-f-]{36}$/)
    }
    expect(new Set(categories.map((c) => c.id)).size).toBe(10)
  })

  it('enforces the category type CHECK', async () => {
    const adapter = await migratedDb()
    await expect(
      adapter.run(
        `INSERT INTO categories (id, name, type, created_at, updated_at)
         VALUES ('x', 'X', 'uang', 'now', 'now')`,
      ),
    ).rejects.toThrow()
  })

  it('enforces budgets UNIQUE(month, category_id)', async () => {
    const adapter = await migratedDb()
    const cat = '10000000-0000-4000-8000-000000000001'

    await insertBudget(adapter, 'b1', cat)
    await insertBudget(adapter, 'b2', '10000000-0000-4000-8000-000000000002')
    await expect(insertBudget(adapter, 'b3', cat)).rejects.toThrow(/UNIQUE/)
  })

  it('enforces the transactions.category_id foreign key', async () => {
    const adapter = await migratedDb()
    await expect(
      adapter.run(
        `INSERT INTO transactions (id, type, amount_idr, category_id, date, created_at, updated_at)
         VALUES ('t1', 'keluar', 5000, 'kategori-tidak-ada', '2026-12-13', 'now', 'now')`,
      ),
    ).rejects.toThrow(/FOREIGN KEY/)
  })
})
