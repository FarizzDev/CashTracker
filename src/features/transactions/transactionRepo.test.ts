import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { DbAdapter } from '../../shared/db'
import { createSqlJsAdapter, openSqlJsDb } from '../../shared/db'
import { migrate } from '../../shared/db/migrate'
import { MIGRATIONS } from '../../shared/db/migrations'
import { createTransactionRepo } from './transactionRepo'

let db: DbAdapter | null = null
let repo: ReturnType<typeof createTransactionRepo>

beforeEach(async () => {
  const adapter = createSqlJsAdapter(await openSqlJsDb())
  await migrate(adapter, MIGRATIONS)
  db = adapter
  repo = createTransactionRepo(adapter)
})

afterEach(async () => {
  await db?.close()
  db = null
})

// Helper: inject a transaction directly (bypasses repo logic for FK/date setup)
async function insertTransaction(
  db: DbAdapter,
  id: string,
  type: 'masuk' | 'keluar',
  amountIdr: number,
  categoryId: string | null,
  date: string,
) {
  await db.run(
    `INSERT INTO transactions (id, type, amount_idr, category_id, date, note, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, NULL, '2026-12-01T00:00:00.000Z', '2026-12-01T00:00:00.000Z')`,
    [id, type, amountIdr, categoryId, date],
  )
}

// Helper: get a valid seed category ID (from migration 001)
async function seedKeluarId(db: DbAdapter): Promise<string> {
  const rows = await db.query<{ id: string }>(
    "SELECT id FROM categories WHERE type = 'keluar' AND archived = 0 LIMIT 1",
  )
  return rows[0]!.id
}

// ---------------------------------------------------------------------------
// create
// ---------------------------------------------------------------------------
describe('create', () => {
  it('inserts a transaction and returns it with generated id and timestamps', async () => {
    const catId = await seedKeluarId(db!)
    const tx = await repo.create({
      type: 'keluar',
      amountIdr: 50000,
      date: '2026-12-13',
      categoryId: catId,
      note: 'Test',
    })

    expect(tx.id).toMatch(/^[0-9a-f-]{36}$/)
    expect(tx.type).toBe('keluar')
    expect(tx.amountIdr).toBe(50000)
    expect(tx.date).toBe('2026-12-13')
    expect(tx.categoryId).toBe(catId)
    expect(tx.note).toBe('Test')
    expect(tx.createdAt).toBeTruthy()
    expect(tx.updatedAt).toBeTruthy()
  })

  it('accepts a transaction without category or note', async () => {
    const tx = await repo.create({
      type: 'masuk',
      amountIdr: 1000000,
      date: '2026-12-01',
    })
    expect(tx.categoryId).toBeNull()
    expect(tx.note).toBeNull()
  })

  it('rejects invalid type', async () => {
    await expect(
      repo.create({
        type: 'invalid' as 'masuk',
        amountIdr: 1000,
        date: '2026-12-01',
      }),
    ).rejects.toThrow(/tidak valid/i)
  })

  it('rejects negative amount', async () => {
    await expect(
      repo.create({ type: 'keluar', amountIdr: -1, date: '2026-12-01' }),
    ).rejects.toThrow(/integer rupiah/)
  })

  it('rejects invalid date format', async () => {
    await expect(
      repo.create({ type: 'keluar', amountIdr: 1000, date: '2026/12/01' }),
    ).rejects.toThrow(/YYYY-MM-DD/i)
  })

  it('rejects non-existent category', async () => {
    await expect(
      repo.create({
        type: 'keluar',
        amountIdr: 1000,
        date: '2026-12-01',
        categoryId: 'not-a-real-category',
      }),
    ).rejects.toThrow(/FOREIGN KEY/i)
  })
})

// ---------------------------------------------------------------------------
// update
// ---------------------------------------------------------------------------
describe('update', () => {
  it('updates specified fields and bumps updated_at', async () => {
    const catId = await seedKeluarId(db!)
    const created = await repo.create({
      type: 'keluar',
      amountIdr: 50000,
      date: '2026-12-01',
      categoryId: catId,
    })

    await new Promise((r) => setTimeout(r, 10))
    const updated = await repo.update(created.id, {
      amountIdr: 75000,
      note: 'Updated',
    })

    expect(updated.amountIdr).toBe(75000)
    expect(updated.note).toBe('Updated')
    expect(updated.updatedAt).not.toBe(created.updatedAt)
  })

  it('throws when updating non-existent id', async () => {
    await expect(
      repo.update('00000000-0000-0000-0000-000000000000', { amountIdr: 1 }),
    ).rejects.toThrow(/tidak ditemukan/)
  })

  it('returns unchanged record when no fields are provided', async () => {
    const tx = await repo.create({
      type: 'masuk',
      amountIdr: 10000,
      date: '2026-12-01',
    })
    const result = await repo.update(tx.id, {})
    expect(result.id).toBe(tx.id)
    expect(result.amountIdr).toBe(10000)
  })
})

// ---------------------------------------------------------------------------
// remove
// ---------------------------------------------------------------------------
describe('remove', () => {
  it('returns true when a row was deleted', async () => {
    const tx = await repo.create({
      type: 'keluar',
      amountIdr: 1000,
      date: '2026-12-01',
    })
    const removed = await repo.remove(tx.id)
    expect(removed).toBe(true)
    expect(await repo.getById(tx.id)).toBeNull()
  })

  it('returns false when no row matched', async () => {
    const removed = await repo.remove('00000000-0000-0000-0000-000000000000')
    expect(removed).toBe(false)
  })
})

// ---------------------------------------------------------------------------
// getById
// ---------------------------------------------------------------------------
describe('getById', () => {
  it('returns the transaction when found', async () => {
    const tx = await repo.create({
      type: 'keluar',
      amountIdr: 5000,
      date: '2026-12-13',
    })
    const found = await repo.getById(tx.id)
    expect(found?.id).toBe(tx.id)
  })

  it('returns null when not found', async () => {
    const found = await repo.getById('00000000-0000-0000-0000-000000000000')
    expect(found).toBeNull()
  })
})

// ---------------------------------------------------------------------------
// restore (undo)
// ---------------------------------------------------------------------------
describe('restore', () => {
  it('reinserts a deleted transaction with its original id and timestamps', async () => {
    const tx = await repo.create({
      type: 'keluar',
      amountIdr: 12345,
      date: '2026-10-15',
    })
    await repo.remove(tx.id)

    const restored = await repo.restore(tx)

    expect(restored.id).toBe(tx.id)
    expect(restored.amountIdr).toBe(12345)
    expect(restored.date).toBe('2026-10-15')
  })

  it('throws when id already exists', async () => {
    const tx = await repo.create({
      type: 'masuk',
      amountIdr: 999,
      date: '2026-11-01',
    })
    await expect(repo.restore(tx)).rejects.toThrow(/sudah ada/)
  })

  it('throws when restoring a transaction without id', async () => {
    await expect(
      repo.restore({
        ...(await repo.create({
          type: 'keluar',
          amountIdr: 1,
          date: '2026-12-01',
        })),
        id: '',
      }),
    ).rejects.toThrow(/tanpa id/)
  })
})

// ---------------------------------------------------------------------------
// listByMonth
// ---------------------------------------------------------------------------
describe('listByMonth', () => {
  it('returns all transactions in the given month, sorted date desc', async () => {
    const catId = await seedKeluarId(db!)
    await insertTransaction(db!, 't1', 'keluar', 1000, catId, '2026-12-01')
    await insertTransaction(db!, 't2', 'keluar', 2000, catId, '2026-12-15')
    await insertTransaction(db!, 't3', 'keluar', 3000, catId, '2026-11-30')

    const results = await repo.listByMonth({ month: '2026-12' })
    expect(results.map((t) => t.id)).toEqual(['t2', 't1'])
  })

  it('filters by type when specified', async () => {
    const catId = await seedKeluarId(db!)
    await insertTransaction(db!, 'ti', 'masuk', 1000, null, '2026-12-10')
    await insertTransaction(db!, 'to', 'keluar', 1000, catId, '2026-12-10')

    const masuk = await repo.listByMonth({ month: '2026-12', type: 'masuk' })
    const keluar = await repo.listByMonth({ month: '2026-12', type: 'keluar' })

    expect(masuk).toHaveLength(1)
    expect(masuk[0]!.id).toBe('ti')
    expect(keluar).toHaveLength(1)
    expect(keluar[0]!.id).toBe('to')
  })

  it('filters by categoryId', async () => {
    const catA = await seedKeluarId(db!)
    // Insert another category manually
    await db!.run(
      `INSERT INTO categories (id, name, type, icon, is_default, archived, created_at, updated_at)
       VALUES ('cat-b', 'B', 'keluar', NULL, 0, 0, '2026-01-01T00:00:00Z', '2026-01-01T00:00:00Z')`,
    )
    await insertTransaction(db!, 't1', 'keluar', 1000, catA, '2026-12-05')
    await insertTransaction(db!, 't2', 'keluar', 2000, 'cat-b', '2026-12-05')

    const filtered = await repo.listByMonth({
      month: '2026-12',
      categoryId: catA,
    })
    expect(filtered.map((t) => t.id)).toEqual(['t1'])
  })

  it('filters to uncategorized when categoryId is null', async () => {
    const catId = await seedKeluarId(db!)
    await insertTransaction(db!, 't1', 'keluar', 1000, catId, '2026-12-06')
    await insertTransaction(db!, 't2', 'keluar', 2000, null, '2026-12-06')

    const uncategorized = await repo.listByMonth({
      month: '2026-12',
      categoryId: null,
    })
    expect(uncategorized).toHaveLength(1)
    expect(uncategorized[0]!.id).toBe('t2')
  })

  it('returns empty array for a month with no transactions', async () => {
    const results = await repo.listByMonth({ month: '2025-01' })
    expect(results).toEqual([])
  })
})

// ---------------------------------------------------------------------------
// summaryForMonth
// ---------------------------------------------------------------------------
describe('summaryForMonth', () => {
  it('returns zeros for a month with no transactions', async () => {
    const summary = await repo.summaryForMonth('2025-01')
    expect(summary).toEqual({ income: 0, expense: 0, balance: 0 })
  })

  it('sums income and expense correctly', async () => {
    const catId = await seedKeluarId(db!)
    await insertTransaction(db!, 'i1', 'masuk', 1000000, null, '2026-12-01')
    await insertTransaction(db!, 'i2', 'masuk', 500000, null, '2026-12-15')
    await insertTransaction(db!, 'e1', 'keluar', 300000, catId, '2026-12-05')
    await insertTransaction(db!, 'e2', 'keluar', 200000, catId, '2026-12-20')

    const summary = await repo.summaryForMonth('2026-12')
    expect(summary.income).toBe(1500000)
    expect(summary.expense).toBe(500000)
    expect(summary.balance).toBe(1000000)
  })

  it('ignores transactions from other months', async () => {
    const catId = await seedKeluarId(db!)
    await insertTransaction(db!, 't1', 'masuk', 100000, null, '2026-11-30')
    await insertTransaction(db!, 't2', 'masuk', 200000, null, '2026-12-01')
    await insertTransaction(db!, 't3', 'keluar', 50000, catId, '2026-12-31')
    await insertTransaction(db!, 't4', 'keluar', 100000, catId, '2027-01-01')

    const summary = await repo.summaryForMonth('2026-12')
    expect(summary.income).toBe(200000)
    expect(summary.expense).toBe(50000)
    expect(summary.balance).toBe(150000)
  })
})

// ---------------------------------------------------------------------------
// latest
// ---------------------------------------------------------------------------
describe('latest', () => {
  it('returns the n most recent transactions across all months', async () => {
    const catId = await seedKeluarId(db!)
    await insertTransaction(db!, 't1', 'masuk', 1000, null, '2025-01-01')
    await insertTransaction(db!, 't2', 'masuk', 2000, null, '2025-06-15')
    await insertTransaction(db!, 't3', 'masuk', 3000, null, '2026-01-01')
    await insertTransaction(db!, 't4', 'masuk', 4000, null, '2026-06-01')
    await insertTransaction(db!, 't5', 'keluar', 5000, catId, '2026-12-13')

    const latest3 = await repo.latest(3)
    expect(latest3.map((t) => t.id)).toEqual(['t5', 't4', 't3'])

    const latest2 = await repo.latest(2)
    expect(latest2.map((t) => t.id)).toEqual(['t5', 't4'])
  })

  it('returns empty array when n is 0', async () => {
    const results = await repo.latest(0)
    expect(results).toEqual([])
  })

  it('throws for negative n', async () => {
    await expect(repo.latest(-1)).rejects.toThrow(/integer.*>= 0/)
  })

  it('returns all transactions when n exceeds the count', async () => {
    await insertTransaction(db!, 'a', 'masuk', 1, null, '2026-01-01')
    await insertTransaction(db!, 'b', 'masuk', 2, null, '2026-02-01')
    const results = await repo.latest(100)
    expect(results).toHaveLength(2)
  })
})
