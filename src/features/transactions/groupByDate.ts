import type { Transaction } from '../../shared/db'

/**
 * Kelompokkan transaksi per tanggal.
 * - Satu grup per tanggal unik (berdasarkan kemunculan pertama).
 * - Item dalam grup urutannya dipertahankan.
 * - Tanggal yang tidak berurutan tetap satu grup.
 */
export function groupByDate(transactions: Transaction[]): {
  date: string
  items: Transaction[]
}[] {
  const seen = new Map<string, number>()
  const groups: { date: string; items: Transaction[] }[] = []

  for (const tx of transactions) {
    if (!seen.has(tx.date)) {
      seen.set(tx.date, groups.length)
      groups.push({ date: tx.date, items: [] })
    }
    groups[seen.get(tx.date)!].items.push(tx)
  }

  return groups
}
