import type { DbAdapter, DbParams } from '../../shared/db/adapter'
import type { Budget } from '../../shared/db/types'
import { rowToBudget, type BudgetRow } from '../../shared/db/mappers'
import { newUuid } from '../../shared/db/uuid'
import { addMonths } from '../../shared/lib/date'

/** Anggaran per kategori atau total bulan (categoryId null), selalu integer rupiah. */
export interface BudgetInput {
  /** Format YYYY-MM. */
  month: string
  /** null = anggaran total bulan. */
  categoryId: string | null
  amountIdr: number
}

const SELECT_COLUMNS =
  'id, month, category_id, amount_idr, created_at, updated_at'

/** Urut stabil: total bulan dulu, lalu per kategori berdasarkan id. */
const ORDER = 'ORDER BY category_id IS NOT NULL, category_id'

function assertMonth(month: string): void {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
    throw new Error(`month tidak valid: ${month}`)
  }
}

function assertAmount(amount: number): void {
  if (!Number.isSafeInteger(amount) || amount < 0) {
    throw new Error(`amount harus integer >= 0: ${amount}`)
  }
}

/**
 * Repository anggaran di atas DbAdapter. Semua uang integer rupiah dan
 * UNIQUE(month, category_id) di skema dijaga lewat upsert, bukan insert buta.
 */
export function createBudgetRepo(db: DbAdapter) {
  async function listByMonth(month: string): Promise<Budget[]> {
    assertMonth(month)
    const rows = await db.query<BudgetRow>(
      `SELECT ${SELECT_COLUMNS} FROM budgets WHERE month = ? ${ORDER}`,
      [month],
    )
    return rows.map(rowToBudget)
  }

  async function findByKey(
    month: string,
    categoryId: string | null,
  ): Promise<Budget | null> {
    const params: DbParams =
      categoryId === null ? [month] : [month, categoryId]
    const rows = await db.query<BudgetRow>(
      `SELECT ${SELECT_COLUMNS} FROM budgets
       WHERE month = ? AND category_id IS ${categoryId === null ? 'NULL' : '?'}
       LIMIT 1`,
      params,
    )
    const row = rows[0]
    return row ? rowToBudget(row) : null
  }

  /**
   * Simpan anggaran untuk satu bulan + kategori (null = total). Bila sudah ada,
   * baris itu diubah; tidak pernah menambah baris kedua untuk kunci yang sama.
   */
  async function upsert(input: BudgetInput): Promise<Budget> {
    const { month, categoryId, amountIdr } = input
    assertMonth(month)
    assertAmount(amountIdr)
    const now = new Date().toISOString()
    const existing = await findByKey(month, categoryId)

    if (existing) {
      await db.run(
        'UPDATE budgets SET amount_idr = ?, updated_at = ? WHERE id = ?',
        [amountIdr, now, existing.id],
      )
      return { ...existing, amountIdr, updatedAt: now }
    }

    const id = newUuid()
    await db.run(
      `INSERT INTO budgets (id, month, category_id, amount_idr, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [id, month, categoryId, amountIdr, now, now],
    )
    return {
      id,
      month,
      categoryId,
      amountIdr,
      createdAt: now,
      updatedAt: now,
    }
  }

  /** Hapus anggaran bulan + kategori; balikan true bila ada baris terhapus. */
  async function remove(month: string, categoryId: string | null): Promise<boolean> {
    assertMonth(month)
    const existing = await findByKey(month, categoryId)
    if (!existing) return false
    const removed = await db.run('DELETE FROM budgets WHERE id = ?', [existing.id])
    return removed > 0
  }

  /**
   * Salin semua anggaran bulan sebelumnya ke `month`, hanya untuk kunci
   * (kategori/total) yang belum punya anggaran; yang sudah ada tidak ditimpa.
   * Balikan jumlah baris yang disalin.
   */
  async function copyFromPreviousMonth(month: string): Promise<number> {
    assertMonth(month)
    const previous = await listByMonth(addMonths(month, -1))
    if (previous.length === 0) return 0

    return db.transaction(async (tx) => {
      const now = new Date().toISOString()
      let copied = 0
      for (const budget of previous) {
        const existing = await tx.query<{ id: string }>(
          `SELECT id FROM budgets
           WHERE month = ? AND category_id IS ${budget.categoryId === null ? 'NULL' : '?'}
           LIMIT 1`,
          budget.categoryId === null ? [month] : [month, budget.categoryId],
        )
        if (existing.length > 0) continue
        await tx.run(
          `INSERT INTO budgets (id, month, category_id, amount_idr, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [
            newUuid(),
            month,
            budget.categoryId,
            budget.amountIdr,
            now,
            now,
          ],
        )
        copied++
      }
      return copied
    })
  }

  return { upsert, remove, listByMonth, copyFromPreviousMonth }
}

export type BudgetRepo = ReturnType<typeof createBudgetRepo>
