import { afterEach, describe, expect, it } from 'vitest'
import type { DbAdapter } from '../../shared/db/adapter'
import { migrate } from '../../shared/db/migrate'
import { MIGRATIONS } from '../../shared/db/migrations'
import {
  createSqlJsAdapter,
  openSqlJsDb,
} from '../../shared/db/sqljs-adapter'
import { createBudgetRepo } from './budgetRepo'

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

async function countBudgets(adapter: DbAdapter, month: string) {
  const rows = await adapter.query<{ n: number }>(
    'SELECT COUNT(*) AS n FROM budgets WHERE month = ?',
    [month],
  )
  return rows[0]?.n ?? 0
}

const MAKAN = '10000000-0000-4000-8000-000000000001'
const TRANSPORT = '10000000-0000-4000-8000-000000000002'

describe('budgetRepo.upsert', () => {
  it('menyimpan anggaran baru dengan field lengkap', async () => {
    const adapter = await migratedDb()
    const repo = createBudgetRepo(adapter)

    const budget = await repo.upsert({
      month: '2026-12',
      categoryId: MAKAN,
      amountIdr: 500000,
    })

    expect(budget).toMatchObject({
      month: '2026-12',
      categoryId: MAKAN,
      amountIdr: 500000,
    })
    expect(budget.id).toMatch(/^[0-9a-f-]{36}$/)
    expect(await repo.listByMonth('2026-12')).toEqual([budget])
  })

  it('upsert kunci yang sama mengubah baris, tidak menambah duplikat', async () => {
    const adapter = await migratedDb()
    const repo = createBudgetRepo(adapter)

    const first = await repo.upsert({
      month: '2026-12',
      categoryId: MAKAN,
      amountIdr: 500000,
    })
    const second = await repo.upsert({
      month: '2026-12',
      categoryId: MAKAN,
      amountIdr: 750000,
    })

    expect(second.id).toBe(first.id)
    expect(second.amountIdr).toBe(750000)
    expect(await countBudgets(adapter, '2026-12')).toBe(1)
    const list = await repo.listByMonth('2026-12')
    expect(list).toHaveLength(1)
    expect(list[0]?.amountIdr).toBe(750000)
  })

  it('total bulan (categoryId null) juga unik per bulan', async () => {
    const adapter = await migratedDb()
    const repo = createBudgetRepo(adapter)

    await repo.upsert({ month: '2026-12', categoryId: null, amountIdr: 1000000 })
    await repo.upsert({ month: '2026-12', categoryId: null, amountIdr: 2000000 })

    expect(await countBudgets(adapter, '2026-12')).toBe(1)
    const list = await repo.listByMonth('2026-12')
    expect(list).toHaveLength(1)
    expect(list[0]).toMatchObject({ categoryId: null, amountIdr: 2000000 })
  })

  it('kategori dan total bulan hidup berdampingan, urut total dulu', async () => {
    const adapter = await migratedDb()
    const repo = createBudgetRepo(adapter)

    await repo.upsert({ month: '2026-12', categoryId: TRANSPORT, amountIdr: 200000 })
    await repo.upsert({ month: '2026-12', categoryId: MAKAN, amountIdr: 500000 })
    await repo.upsert({ month: '2026-12', categoryId: null, amountIdr: 1000000 })

    const list = await repo.listByMonth('2026-12')
    expect(list.map((b) => b.categoryId)).toEqual([null, MAKAN, TRANSPORT])
  })

  it('menolak bulan tidak valid dan nominal negatif/bukan integer', async () => {
    const adapter = await migratedDb()
    const repo = createBudgetRepo(adapter)

    await expect(
      repo.upsert({ month: '2026-13', categoryId: MAKAN, amountIdr: 1000 }),
    ).rejects.toThrow(/month tidak valid/)
    await expect(
      repo.upsert({ month: '2026-12', categoryId: MAKAN, amountIdr: -1 }),
    ).rejects.toThrow(/amount/)
    await expect(
      repo.upsert({ month: '2026-12', categoryId: MAKAN, amountIdr: 1.5 }),
    ).rejects.toThrow(/amount/)
  })
})

describe('budgetRepo.remove', () => {
  it('menghapus baris yang ada dan balikan false bila tidak ada', async () => {
    const adapter = await migratedDb()
    const repo = createBudgetRepo(adapter)

    await repo.upsert({ month: '2026-12', categoryId: MAKAN, amountIdr: 500000 })

    expect(await repo.remove('2026-12', MAKAN)).toBe(true)
    expect(await repo.remove('2026-12', MAKAN)).toBe(false)
    expect(await repo.listByMonth('2026-12')).toEqual([])
  })
})

describe('budgetRepo.copyFromPreviousMonth', () => {
  it('menyalin semua anggaran bulan sebelumnya ke bulan kosong', async () => {
    const adapter = await migratedDb()
    const repo = createBudgetRepo(adapter)

    await repo.upsert({ month: '2026-11', categoryId: null, amountIdr: 3000000 })
    await repo.upsert({ month: '2026-11', categoryId: MAKAN, amountIdr: 500000 })
    await repo.upsert({
      month: '2026-11',
      categoryId: TRANSPORT,
      amountIdr: 200000,
    })

    expect(await repo.copyFromPreviousMonth('2026-12')).toBe(3)

    const list = await repo.listByMonth('2026-12')
    expect(list).toHaveLength(3)
    expect(list).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ categoryId: null, amountIdr: 3000000 }),
        expect.objectContaining({ categoryId: MAKAN, amountIdr: 500000 }),
        expect.objectContaining({ categoryId: TRANSPORT, amountIdr: 200000 }),
      ]),
    )
  })

  it('tidak menimpa anggaran yang sudah ada di bulan tujuan', async () => {
    const adapter = await migratedDb()
    const repo = createBudgetRepo(adapter)

    await repo.upsert({ month: '2026-11', categoryId: MAKAN, amountIdr: 500000 })
    await repo.upsert({
      month: '2026-11',
      categoryId: TRANSPORT,
      amountIdr: 200000,
    })
    await repo.upsert({
      month: '2026-12',
      categoryId: MAKAN,
      amountIdr: 999000,
    })

    expect(await repo.copyFromPreviousMonth('2026-12')).toBe(1)

    const list = await repo.listByMonth('2026-12')
    expect(list).toHaveLength(2)
    const makan = list.find((b) => b.categoryId === MAKAN)
    const transport = list.find((b) => b.categoryId === TRANSPORT)
    expect(makan?.amountIdr).toBe(999000)
    expect(transport?.amountIdr).toBe(200000)
  })

  it('idempoten: salinan kedua tidak menambah baris', async () => {
    const adapter = await migratedDb()
    const repo = createBudgetRepo(adapter)

    await repo.upsert({ month: '2026-11', categoryId: MAKAN, amountIdr: 500000 })

    expect(await repo.copyFromPreviousMonth('2026-12')).toBe(1)
    expect(await repo.copyFromPreviousMonth('2026-12')).toBe(0)
    expect(await countBudgets(adapter, '2026-12')).toBe(1)
  })

  it('bulan sebelumnya kosong: tidak menyalin apa pun', async () => {
    const adapter = await migratedDb()
    const repo = createBudgetRepo(adapter)

    expect(await repo.copyFromPreviousMonth('2026-01')).toBe(0)
    expect(await repo.listByMonth('2026-01')).toEqual([])
  })

  it('menyeberang tahun: Januari menyalin dari Desember', async () => {
    const adapter = await migratedDb()
    const repo = createBudgetRepo(adapter)

    await repo.upsert({ month: '2026-12', categoryId: MAKAN, amountIdr: 500000 })

    expect(await repo.copyFromPreviousMonth('2027-01')).toBe(1)
    const list = await repo.listByMonth('2027-01')
    expect(list[0]).toMatchObject({ categoryId: MAKAN, amountIdr: 500000 })
  })
})
