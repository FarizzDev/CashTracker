import type { DbAdapter } from '../../shared/db/adapter'
import { monthRange } from '../../shared/lib/date'

/** Status anggaran sesuai DS: aman < 80%, hampir 80–100%, terlewati > 100%. */
export type BudgetStatus = 'aman' | 'hampir' | 'terlewati'

export interface BudgetStatusResult {
  /** Persen terpakai, integer dibulatkan ke bawah; bisa > 100. */
  percent: number
  /** Sisa rupiah; negatif bila terlewati. */
  remaining: number
  status: BudgetStatus
}

/** Pengeluaran per kategori untuk satu bulan. */
export interface CategorySpending {
  categoryId: string | null
  amountIdr: number
}

/**
 * Status anggaran sebagai persen integer, tanpa floating point:
 * floor(spent * 100 / limit). Batas 0 (tidak ada anggaran) tidak pernah
 * membagi: percent 0 bila tidak ada pengeluaran, dan 100 dengan status
 * terlewati begitu ada pengeluaran.
 */
export function budgetStatus(spent: number, limit: number): BudgetStatusResult {
  const used = Math.max(0, Math.trunc(spent))
  const cap = Math.max(0, Math.trunc(limit))

  if (cap <= 0) {
    // Tanpa anggaran: tidak ada pembagian nol; pengeluaran apa pun = terlewati.
    const over = used > 0
    return {
      percent: over ? 100 : 0,
      remaining: used > 0 ? -used : 0,
      status: over ? 'terlewati' : 'aman',
    }
  }

  // Integer murni: Math.floor(used * 100 / cap). Aman: used < 2^53 / 100.
  const percent = Math.floor((used * 100) / cap)
  const remaining = cap - used
  const status: BudgetStatus =
    percent > 100 ? 'terlewati' : percent >= 80 ? 'hampir' : 'aman'

  return { percent, remaining, status }
}

interface SumRow {
  total: number
}

/**
 * Query agregat anggaran dari tabel transactions: pengeluaran per kategori
 * (termasuk kategori yang diarsipkan) dan total pengeluaran satu bulan.
 */
export function createBudgetQueries(db: DbAdapter) {
  async function spentByCategory(month: string): Promise<CategorySpending[]> {
    const { start, end } = monthRange(month)
    const rows = await db.query<{ category_id: string | null; total: number }>(
      `SELECT category_id, SUM(amount_idr) AS total
       FROM transactions
       WHERE type = 'keluar' AND date BETWEEN ? AND ?
       GROUP BY category_id
       ORDER BY total DESC, category_id`,
      [start, end],
    )
    return rows.map((row) => ({
      categoryId: row.category_id,
      amountIdr: Number(row.total),
    }))
  }

  async function totalExpense(month: string): Promise<number> {
    const { start, end } = monthRange(month)
    const rows = await db.query<SumRow>(
      `SELECT COALESCE(SUM(amount_idr), 0) AS total
       FROM transactions
       WHERE type = 'keluar' AND date BETWEEN ? AND ?`,
      [start, end],
    )
    return Number(rows[0]?.total ?? 0)
  }

  return { spentByCategory, totalExpense }
}

export type BudgetQueries = ReturnType<typeof createBudgetQueries>
