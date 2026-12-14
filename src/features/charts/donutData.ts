export interface DonutSegmentInput {
  /** Kunci stabil untuk warna dan animasi (mis. id kategori). */
  key: string
  label: string
  icon?: string | null
  /** Nominal rupiah; dibulatkan ke integer dan dijepit di 0. */
  value: number
}

/** Jumlah warna palet kategorikal (lihat --chart-c0..c7 di charts-page.css). */
export const DONUT_PALETTE_SIZE = 8

/** Satu potong donat yang sudah dinormalisasi dan siap digambar. */
export interface DonutSegment extends DonutSegmentInput {
  value: number
  /** Indeks dalam palet warna kategori (0..paletteSize-1). */
  colorIndex: number
  /** Pangsa terhadap total, pecahan 0..1 (presisi penuh, bukan persen). */
  share: number
  /** Persen integer untuk label; pembulatan per potong. */
  percent: number
  /** Offset busur (fraksi lingkaran 0..1) dari titik awal. */
  offset: number
  /** Panjang busur (fraksi lingkaran 0..1). */
  length: number
}

export interface DonutModel {
  segments: DonutSegment[]
  total: number
}

function toAmount(value: number): number {
  return Number.isFinite(value) && value > 0 ? Math.round(value) : 0
}

/**
 * Model donat dari daftar kategori: nilai dijepit, potong nol dibuang,
 * pangsa dihitung dari total potong yang tersisa (selalu berjumlah 1),
 * dan warna diberikan berurutan sesuai urutan data (terbesar dulu).
 * Total kosong → segments [] tanpa pembagian nol.
 */
export function donutModel(
  items: readonly DonutSegmentInput[],
  paletteSize: number,
): DonutModel {
  const positive = items
    .map((item) => ({ ...item, value: toAmount(item.value) }))
    .filter((item) => item.value > 0)
  const total = positive.reduce((sum, item) => sum + item.value, 0)
  if (total <= 0 || paletteSize <= 0) return { segments: [], total: 0 }

  let offset = 0
  const segments = positive.map((item, index) => {
    const share = item.value / total
    const segment: DonutSegment = {
      ...item,
      colorIndex: index % paletteSize,
      share,
      percent: Math.round(share * 100),
      offset,
      length: share,
    }
    offset += share
    return segment
  })
  return { segments, total }
}

/** Persen perubahan; null bila pembanding kosong (tidak pernah bagi nol). */
export function changePercent(
  current: number,
  previous: number,
): number | null {
  if (previous <= 0) return null
  return Math.round(((current - previous) * 100) / previous)
}

/** Batas persen delta: di atas ini dipakai selisih nominal, bukan persen. */
export const MAX_DELTA_PERCENT = 999

/** Perubahan minimal (%) agar badge delta kategori dianggap berarti. */
export const SIGNIFICANT_DELTA_PERCENT = 5

/** Gaya warna delta: up = nominal naik, down = turun, same = sama. */
export type DeltaDirection = 'up' | 'down' | 'same'

/** Makna delta untuk pengguna: baik, buruk, atau netral. */
export type DeltaStatus = 'good' | 'bad' | 'neutral'

export interface DeltaLabel {
  direction: DeltaDirection
  /** Teks siap tampil, mis. '↑ 12% dari bulan lalu'. */
  text: string
  /** Persen mentah (bisa >999), null bila pembanding kosong. */
  percent: number | null
  /** True bila persen melewati batas dan dipakai selisih nominal. */
  capped: boolean
}

/**
 * Teks delta di tengah donat. Persen dibatasi: di atas MAX_DELTA_PERCENT
 * dipakai selisih nominal ("selisih Rp X") karena persen raksasa tidak
 * bermakna. null bila bulan lalu tanpa data.
 */
export function deltaLabel(
  current: number,
  previous: number,
  formatNominal: (value: number) => string,
): DeltaLabel | null {
  const percent = changePercent(current, previous)
  if (percent === null) return null
  const direction = percent > 0 ? 'up' : percent < 0 ? 'down' : 'same'
  const arrow = direction === 'up' ? '↑ ' : direction === 'down' ? '↓ ' : ''
  if (Math.abs(percent) > MAX_DELTA_PERCENT) {
    return {
      direction,
      text: `${arrow}selisih ${formatNominal(Math.abs(current - previous))} dari bulan lalu`,
      percent,
      capped: true,
    }
  }
  const body =
    direction === 'same'
      ? 'sama dengan bulan lalu'
      : `${Math.abs(percent)}% dari bulan lalu`
  return { direction, text: `${arrow}${body}`, percent, capped: false }
}

/**
 * Badge delta ringkas untuk kartu kategori: hanya bila perubahan berarti
 * (≥ SIGNIFICANT_DELTA_PERCENT). Persen di atas batas diganti nominal.
 */
export function badgeDelta(
  current: number,
  previous: number,
  formatNominal: (value: number) => string,
): DeltaLabel | null {
  const percent = changePercent(current, previous)
  if (percent === null || Math.abs(percent) < SIGNIFICANT_DELTA_PERCENT) {
    return null
  }
  const direction = percent > 0 ? 'up' : 'down'
  const arrow = direction === 'up' ? '↑ ' : '↓ '
  if (Math.abs(percent) > MAX_DELTA_PERCENT) {
    return {
      direction,
      text: `${arrow}${formatNominal(Math.abs(current - previous))}`,
      percent,
      capped: true,
    }
  }
  return {
    direction,
    text: `${arrow}${Math.abs(percent)}%`,
    percent,
    capped: false,
  }
}

/**
 * Status warna delta: pengeluaran naik itu buruk, pemasukan naik itu baik.
 */
export function deltaStatus(
  label: DeltaLabel | null,
  mode: 'keluar' | 'masuk',
): DeltaStatus {
  if (!label || label.direction === 'same') return 'neutral'
  const rising = label.direction === 'up'
  return (mode === 'masuk') === rising ? 'good' : 'bad'
}
