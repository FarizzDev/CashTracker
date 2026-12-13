/** Token warna batang yang diizinkan (DS bagian 6): teal, rose, abu. */
export type BarChartColor = 'teal' | 'rose' | 'grey'

export interface BarChartItem {
  label: string
  /** Nilai seri utama (rupiah). Dibulatkan ke integer dan dijepit di 0. */
  value: number
  /** Token warna batang utama; default 'rose' (pengeluaran). */
  color?: BarChartColor
  /** Nilai seri pembanding; bila ada, tampil sebagai batang pasangan berpola. */
  compareValue?: number
  /** Token warna batang pembanding; default 'grey'. */
  compareColor?: BarChartColor
}

/** Satu baris grafik yang sudah dinormalisasi dan punya persentase. */
export interface BarChartRow {
  label: string
  value: number
  color: BarChartColor
  compare: number | null
  compareColor: BarChartColor
  /** Porsi nilai utama terhadap total semua seri (persen integer). */
  percent: number
  /** Porsi seri pembanding; null bila baris tidak punya pembanding. */
  comparePercent: number | null
}

/** Nilai aman untuk grafik: finite, tak negatif, integer rupiah. */
function toAmount(value: number): number {
  return Number.isFinite(value) && value > 0 ? Math.round(value) : 0
}

/**
 * Bagian nilai terhadap total semua batang (semua seri), persen integer.
 * Total kosong -> 0, jadi tidak pernah membagi nol. Pembulatan bisa membuat
 * jumlah persen tidak tepat 100.
 */
function sharePercent(value: number, total: number): number {
  if (total <= 0) return 0
  return Math.round((value * 100) / total)
}

/**
 * Baris grafik yang sudah dinormalisasi: nilai dijepit, seri pembanding hanya
 * dipakai bila ada satu pun item yang punya compareValue, dan persentase
 * dihitung dari total semua seri. Dipakai BarChart dan tampilan daftar agar
 * angkanya selalu sama.
 */
export function barChartRows(items: readonly BarChartItem[]): BarChartRow[] {
  const hasCompare = items.some((item) => item.compareValue !== undefined)
  const base = items.map((item) => ({
    label: item.label,
    value: toAmount(item.value),
    color: item.color ?? 'rose',
    compare:
      hasCompare && item.compareValue !== undefined
        ? toAmount(item.compareValue)
        : null,
    compareColor: item.compareColor ?? 'grey',
  }))
  const total = base.reduce(
    (sum, row) => sum + row.value + (row.compare ?? 0),
    0,
  )
  return base.map((row) => ({
    ...row,
    percent: sharePercent(row.value, total),
    comparePercent:
      row.compare === null ? null : sharePercent(row.compare, total),
  }))
}
