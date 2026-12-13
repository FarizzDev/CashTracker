/** Nama bulan singkat Indonesia (FEAT-01): '13 Des 2026'. */
const SHORT_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
]

/** Nama bulan penuh Indonesia: '13 Desember 2026'. */
const FULL_MONTHS = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
]

/** Nama hari Indonesia, indeks 0 = Minggu (sama dengan Date.getDay). */
const DAY_NAMES = [
  'Minggu',
  'Senin',
  'Selasa',
  'Rabu',
  'Kamis',
  'Jumat',
  'Sabtu',
]

/** "YYYY-MM-DD" → Date lokal (bukan UTC, supaya hari tidak bergeser). */
function parseLocalDate(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!match) return null
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
}

/** Tanggal singkat untuk item transaksi, mis. '13 Des 2026'. */
export function formatShortDate(value: string): string {
  const date = parseLocalDate(value)
  if (!date) return value
  return `${date.getDate()} ${SHORT_MONTHS[date.getMonth()]} ${date.getFullYear()}`
}

/** Tanggal panjang untuk header grup, mis. 'Sabtu, 13 Desember 2026'. */
export function formatLongDate(value: string): string {
  const date = parseLocalDate(value)
  if (!date) return value
  return `${DAY_NAMES[date.getDay()]}, ${date.getDate()} ${FULL_MONTHS[date.getMonth()]} ${date.getFullYear()}`
}
