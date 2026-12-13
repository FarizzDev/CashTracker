import type { Transaction } from '../../shared/db'

export interface SeedOptions {
  /** Bulan tempat tanggal disebar, format YYYY-MM. Default 2026-12. */
  month?: string
  /** Kategori yang dipakai bergiliran. Default dua kategori + tanpa kategori. */
  categoryIds?: (string | null)[]
}

/**
 * Transaksi contoh deterministik untuk test daftar/performa (FEAT-01-T09).
 * Tanggal tersebar merata di dalam bulan, tipe dan nominal mengikuti pola
 * tetap supaya hasil test selalu sama di mesin mana pun.
 */
export function seedTransactions(
  count: number,
  options: SeedOptions = {},
): Transaction[] {
  const {
    month = '2026-12',
    categoryIds = ['cat-makan', 'cat-transport', null, 'cat-gaji'],
  } = options
  const [year, monthNumber] = month.split('-').map(Number)
  const daysInMonth = new Date(year, monthNumber, 0).getDate()

  return Array.from({ length: count }, (_, index) => {
    const day = (index % daysInMonth) + 1
    const date = `${month}-${String(day).padStart(2, '0')}`
    const stamp = `${date}T00:00:00.000Z`
    return {
      id: `seed-${index}`,
      type: index % 5 === 0 ? 'masuk' : 'keluar',
      amountIdr: ((index % 40) + 1) * 1000,
      categoryId: categoryIds[index % categoryIds.length] ?? null,
      date,
      note: index % 7 === 0 ? `Catatan ${index}` : null,
      createdAt: stamp,
      updatedAt: stamp,
    } satisfies Transaction
  })
}
