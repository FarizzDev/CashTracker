import { afterEach, describe, expect, it } from 'vitest'
import type { DbAdapter } from '../../shared/db/adapter'
import { migrate } from '../../shared/db/migrate'
import { MIGRATIONS } from '../../shared/db/migrations'
import { createSqlJsAdapter, openSqlJsDb } from '../../shared/db/sqljs-adapter'
import {
  createChartQueries,
  delta,
  deltaText,
  percent,
  previousMonthKey,
} from './chartQueries'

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

async function insertTx(
  adapter: DbAdapter,
  id: string,
  type: 'masuk' | 'keluar',
  categoryId: string | null,
  date: string,
  amountIdr: number,
) {
  return adapter.run(
    `INSERT INTO transactions (id, type, amount_idr, category_id, date, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, '2026-12-13T00:00:00.000Z', '2026-12-13T00:00:00.000Z')`,
    [id, type, amountIdr, categoryId, date],
  )
}

const MAKAN = '10000000-0000-4000-8000-000000000001'
const TRANSPORT = '10000000-0000-4000-8000-000000000002'
const GAJI = '20000000-0000-4000-8000-000000000001'

describe('fungsi murni', () => {
  it('previousMonthKey melewati batas tahun', () => {
    expect(previousMonthKey('2026-01')).toBe('2025-12')
    expect(previousMonthKey('2026-03')).toBe('2026-02')
    expect(previousMonthKey('2026-12')).toBe('2026-11')
  })

  it('percent membulatkan dan tidak membagi nol', () => {
    expect(percent(1, 3)).toBe(33)
    expect(percent(2, 3)).toBe(67)
    expect(percent(5, 0)).toBe(0)
    expect(percent(5, -10)).toBe(0)
    expect(percent(0, 100)).toBe(0)
  })

  it('delta: persen perubahan, null bila pembanding nol/negatif', () => {
    expect(delta(120, 100)).toBe(20)
    expect(delta(80, 100)).toBe(-20)
    expect(delta(100, 0)).toBeNull()
    expect(delta(100, -5)).toBeNull()
  })

  it('deltaText: naik, turun, sama, dan null bila pembanding kosong', () => {
    expect(deltaText(112000, 100000)).toBe('naik 12% dari bulan lalu')
    expect(deltaText(80000, 100000)).toBe('turun 20% dari bulan lalu')
    expect(deltaText(100000, 100000)).toBe('sama dengan bulan lalu')
    expect(deltaText(100000, 0)).toBeNull()
  })
})

describe('chartQueries.totalsByType', () => {
  it('menjumlahkan masuk dan keluar per bulan', async () => {
    const adapter = await migratedDb()
    const queries = createChartQueries(adapter)

    await insertTx(adapter, 't1', 'masuk', GAJI, '2026-12-01', 5000000)
    await insertTx(adapter, 't2', 'keluar', MAKAN, '2026-12-05', 40000)
    await insertTx(adapter, 't3', 'keluar', TRANSPORT, '2026-12-10', 25000)
    // Di luar bulan: tidak dihitung.
    await insertTx(adapter, 't4', 'keluar', MAKAN, '2026-11-30', 999000)

    expect(await queries.totalsByType('2026-12')).toEqual({
      income: 5000000,
      expense: 65000,
    })
  })

  it('bulan kosong → 0/0', async () => {
    const adapter = await migratedDb()
    const queries = createChartQueries(adapter)

    expect(await queries.totalsByType('2026-01')).toEqual({
      income: 0,
      expense: 0,
    })
  })
})

describe('chartQueries.expenseByCategory', () => {
  it('urut amountIdr desc dan hanya pengeluaran', async () => {
    const adapter = await migratedDb()
    const queries = createChartQueries(adapter)

    await insertTx(adapter, 't1', 'keluar', MAKAN, '2026-12-05', 40000)
    await insertTx(adapter, 't2', 'keluar', MAKAN, '2026-12-20', 10000)
    await insertTx(adapter, 't3', 'keluar', TRANSPORT, '2026-12-10', 25000)
    await insertTx(adapter, 't4', 'masuk', GAJI, '2026-12-01', 999000)

    expect(await queries.expenseByCategory('2026-12')).toEqual([
      {
        categoryId: MAKAN,
        categoryName: 'Makan',
        icon: '🍚',
        amountIdr: 50000,
      },
      {
        categoryId: TRANSPORT,
        categoryName: 'Transport',
        icon: '🚌',
        amountIdr: 25000,
      },
    ])
  })

  it('kategori terarsip tetap ikut dan tanpa kategori jadi Tanpa kategori', async () => {
    const adapter = await migratedDb()
    const queries = createChartQueries(adapter)

    await adapter.run('UPDATE categories SET archived = 1 WHERE id = ?', [
      MAKAN,
    ])
    await insertTx(adapter, 't1', 'keluar', MAKAN, '2026-12-05', 30000)
    await insertTx(adapter, 't2', 'keluar', null, '2026-12-06', 7000)

    expect(await queries.expenseByCategory('2026-12')).toEqual([
      {
        categoryId: MAKAN,
        categoryName: 'Makan',
        icon: '🍚',
        amountIdr: 30000,
      },
      {
        categoryId: null,
        categoryName: 'Tanpa kategori',
        icon: null,
        amountIdr: 7000,
      },
    ])
  })

  it('bulan kosong → daftar kosong', async () => {
    const adapter = await migratedDb()
    const queries = createChartQueries(adapter)

    expect(await queries.expenseByCategory('2026-01')).toEqual([])
  })
})
