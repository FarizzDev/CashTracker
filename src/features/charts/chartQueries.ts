import type { DbAdapter } from '../../shared/db/adapter'
import { addMonths, monthRange } from '../../shared/lib/date'

// ---------- Fungsi murni (tanpa dependensi DB) ----------

/** Bulan sebelumnya: addMonths(month, -1), aman melewati tahun. */
export function previousMonthKey(month: string): string {
  return addMonths(month, -1)
}

/**
 * Persen integer: Math.round(part*100/total).
 * total <= 0 → 0 (tidak pernah membagi nol).
 */
export function percent(part: number, total: number): number {
  if (total <= 0) return 0
  return Math.round((part * 100) / total)
}

/**
 * Persen perubahan dari bulan sebelumnya.
 * previous <= 0 → null (tidak dihitung).
 */
export function delta(current: number, previous: number): number | null {
  if (previous <= 0) return null
  return Math.round(((current - previous) * 100) / previous)
}

/**
 * Teks delta bahasa Indonesia dari bulan sebelumnya, mis.
 * 'naik 12% dari bulan lalu'. null bila pembanding kosong.
 */
export function deltaText(current: number, previous: number): string | null {
  const change = delta(current, previous)
  if (change === null) return null
  if (change === 0) return 'sama dengan bulan lalu'
  return change > 0
    ? `naik ${change}% dari bulan lalu`
    : `turun ${Math.abs(change)}% dari bulan lalu`
}

// ---------- Tipe hasil query ----------

export interface TotalByType {
  income: number
  expense: number
}

export interface CategoryExpense {
  categoryId: string | null
  categoryName: string
  icon: string | null
  amountIdr: number
}

export interface ChartQueries {
  totalsByType: (month: string) => Promise<TotalByType>
  expenseByCategory: (month: string) => Promise<CategoryExpense[]>
  incomeByCategory: (month: string) => Promise<CategoryExpense[]>
}

// ---------- Query builder ----------

export function createChartQueries(db: DbAdapter) {
  /**
   * Total pemasukan dan pengeluaran satu bulan.
   * Bulan tanpa transaksi → { income: 0, expense: 0 }.
   */
  async function totalsByType(month: string): Promise<TotalByType> {
    const { start, end } = monthRange(month)
    const rows = await db.query<{ type: string; total: number }>(
      `SELECT type, COALESCE(SUM(amount_idr), 0) AS total
       FROM transactions
       WHERE date BETWEEN ? AND ?
       GROUP BY type`,
      [start, end],
    )
    const income = rows.find((r) => r.type === 'masuk')?.total ?? 0
    const expense = rows.find((r) => r.type === 'keluar')?.total ?? 0
    return { income: Number(income), expense: Number(expense) }
  }

  /**
   * Pengeluaran per kategori satu bulan, urut amountIdr desc.
   * Kategori terarsip tetap ikut; transaksi tanpa kategori → 'Tanpa kategori'.
   */
  async function expenseByCategory(month: string): Promise<CategoryExpense[]> {
    const { start, end } = monthRange(month)
    const rows = await db.query<{
      category_id: string | null
      name: string
      icon: string | null
      total: number
    }>(
      `SELECT t.category_id,
              COALESCE(c.name, 'Tanpa kategori') AS name,
              c.icon,
              SUM(t.amount_idr) AS total
       FROM transactions t
       LEFT JOIN categories c ON t.category_id = c.id
       WHERE t.type = 'keluar' AND t.date BETWEEN ? AND ?
       GROUP BY t.category_id
       ORDER BY total DESC, t.category_id`,
      [start, end],
    )
    return rows.map((r) => ({
      categoryId: r.category_id,
      categoryName: r.name,
      icon: r.icon,
      amountIdr: Number(r.total),
    }))
  }

  /**
   * Pemasukan per kategori satu bulan, urut amountIdr desc.
   * Sama seperti expenseByCategory tetapi untuk type 'masuk'.
   */
  async function incomeByCategory(month: string): Promise<CategoryExpense[]> {
    const { start, end } = monthRange(month)
    const rows = await db.query<{
      category_id: string | null
      name: string
      icon: string | null
      total: number
    }>(
      `SELECT t.category_id,
              COALESCE(c.name, 'Tanpa kategori') AS name,
              c.icon,
              SUM(t.amount_idr) AS total
       FROM transactions t
       LEFT JOIN categories c ON t.category_id = c.id
       WHERE t.type = 'masuk' AND t.date BETWEEN ? AND ?
       GROUP BY t.category_id
       ORDER BY total DESC, t.category_id`,
      [start, end],
    )
    return rows.map((r) => ({
      categoryId: r.category_id,
      categoryName: r.name,
      icon: r.icon,
      amountIdr: Number(r.total),
    }))
  }

  return { totalsByType, expenseByCategory, incomeByCategory }
}

