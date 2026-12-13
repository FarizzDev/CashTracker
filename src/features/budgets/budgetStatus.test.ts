import { afterEach, describe, expect, it } from 'vitest'
import type { DbAdapter } from '../../shared/db/adapter'
import { migrate } from '../../shared/db/migrate'
import { MIGRATIONS } from '../../shared/db/migrations'
import {
  createSqlJsAdapter,
  openSqlJsDb,
} from '../../shared/db/sqljs-adapter'
import { budgetStatus, createBudgetQueries } from './budgetStatus'

let db: DbAdapter | null = null

afterEach(async () => {
  await db?.close()
  db = null
})

async function migratedDb(): Promise<DbAdapter> {
  const adapter = createSqlJsAdapter(await openSqlJsDb())
  db = adapter
  await migrate(adapter, MIGRATIONS)
  return adapter
}

async function insertExpense(
  adapter: DbAdapter,
  id: string,
  categoryId: string | null,
  date: string,
  amountIdr: number,
  type: 'keluar' | 'masuk' = 'keluar',
) {
  return adapter.run(
    `INSERT INTO transactions (id, type, amount_idr, category_id, date, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, '2026-12-13T00:00:00.000Z', '2026-12-13T00:00:00.000Z')`,
    [id, type, amountIdr, categoryId, date],
  )
}

describe('budgetStatus (fungsi murni)', () => {
  it.each([
    { spent: 79, limit: 100, expected: 'aman' },
    { spent: 7900, limit: 10000, expected: 'aman' },
    { spent: 80, limit: 100, expected: 'hampir' },
    { spent: 8000, limit: 10000, expected: 'hampir' },
    { spent: 100, limit: 100, expected: 'hampir' },
    { spent: 101, limit: 100, expected: 'terlewati' },
    { spent: 150, limit: 100, expected: 'terlewati' },
  ])(
    'spent $spent dari limit $limit → $expected',
    ({ spent, limit, expected }) => {
      expect(budgetStatus(spent, limit).status).toBe(expected)
    },
  )

  it('persen dan sisa untuk masing-masing status', () => {
    expect(budgetStatus(79, 100)).toEqual({
      percent: 79,
      remaining: 21,
      status: 'aman',
    })
    expect(budgetStatus(80, 100)).toEqual({
      percent: 80,
      remaining: 20,
      status: 'hampir',
    })
    expect(budgetStatus(100, 100)).toEqual({
      percent: 100,
      remaining: 0,
      status: 'hampir',
    })
    expect(budgetStatus(150, 100)).toEqual({
      percent: 150,
      remaining: -50,
      status: 'terlewati',
    })
  })

  it('persen dibulatkan ke bawah, bukan ke terdekat', () => {
    // 2.999.000 / 3.000.000 = 99.96...% → 99, masih 'hampir'.
    expect(budgetStatus(2_999_000, 3_000_000)).toMatchObject({
      percent: 99,
      status: 'hampir',
    })
  })

  it('limit nol: tanpa pengeluaran aman, ada pengeluaran terlewati tanpa membagi nol', () => {
    expect(budgetStatus(0, 0)).toEqual({
      percent: 0,
      remaining: 0,
      status: 'aman',
    })
    expect(budgetStatus(50000, 0)).toEqual({
      percent: 100,
      remaining: -50000,
      status: 'terlewati',
    })
  })

  it('pengeluaran nol dengan limit positif tetap aman', () => {
    expect(budgetStatus(0, 100000)).toEqual({
      percent: 0,
      remaining: 100000,
      status: 'aman',
    })
  })

  it('nilai negatif atau pecahan dijepit ke integer tak negatif', () => {
    expect(budgetStatus(-5000, 100000)).toMatchObject({
      percent: 0,
      remaining: 100000,
      status: 'aman',
    })
    expect(budgetStatus(100.9, 100)).toMatchObject({ percent: 100 })
  })
})

describe('budgetQueries.spentByCategory', () => {
  it('hanya menjumlahkan pengeluaran bulan terkait, per kategori', async () => {
    const adapter = await migratedDb()
    const queries = createBudgetQueries(adapter)
    const MAKAN = '10000000-0000-4000-8000-000000000001'
    const TRANSPORT = '10000000-0000-4000-8000-000000000002'

    // Bulan Desember 2026: pengeluaran per kategori.
    await insertExpense(adapter, 't1', MAKAN, '2026-12-05', 40000)
    await insertExpense(adapter, 't2', MAKAN, '2026-12-20', 10000)
    await insertExpense(adapter, 't3', TRANSPORT, '2026-12-10', 25000)
    // Di luar bulan: tidak dihitung.
    await insertExpense(adapter, 't4', MAKAN, '2026-11-30', 999000)
    await insertExpense(adapter, 't5', MAKAN, '2027-01-01', 999000)
    // Pemasukan dan pengeluaran tanpa kategori: bukan bagian per kategori.
    await insertExpense(adapter, 't6', null, '2026-12-15', 5000, 'masuk')
    await insertExpense(adapter, 't7', null, '2026-12-16', 7000)

    expect(await queries.spentByCategory('2026-12')).toEqual([
      { categoryId: MAKAN, amountIdr: 50000 },
      { categoryId: TRANSPORT, amountIdr: 25000 },
      { categoryId: null, amountIdr: 7000 },
    ])
  })

  it('totalExpense menjumlahkan seluruh pengeluaran bulan terkait', async () => {
    const adapter = await migratedDb()
    const queries = createBudgetQueries(adapter)
    const MAKAN = '10000000-0000-4000-8000-000000000001'

    await insertExpense(adapter, 't1', MAKAN, '2026-12-05', 40000)
    await insertExpense(adapter, 't2', null, '2026-12-20', 10000)
    await insertExpense(adapter, 't3', MAKAN, '2026-12-31', 25000, 'masuk')
    await insertExpense(adapter, 't4', MAKAN, '2027-01-01', 999000)

    expect(await queries.totalExpense('2026-12')).toBe(50000)
  })

  it('bulan tanpa transaksi: daftar kosong dan total 0', async () => {
    const adapter = await migratedDb()
    const queries = createBudgetQueries(adapter)

    expect(await queries.spentByCategory('2026-01')).toEqual([])
    expect(await queries.totalExpense('2026-01')).toBe(0)
  })
})
