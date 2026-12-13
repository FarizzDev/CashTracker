/* Helper tanggal untuk MonthPicker dan DatePicker. Format kanonik:
 * bulan "YYYY-MM", tanggal "YYYY-MM-DD" (sama dengan nilai input native). */

export const MONTH_NAMES_ID = [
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

const pad = (n: number) => String(n).padStart(2, '0')

/** "YYYY-MM" dari tanggal lokal. */
export function toYearMonth(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}`
}

/** Tanggal pertama dari bulan "YYYY-MM". */
export function parseYearMonth(value: string): Date {
  const [year, month] = value.split('-').map(Number)
  return new Date(year, month - 1, 1)
}

/** Label Indonesia, mis. "Desember 2026". */
export function monthLabel(value: string): string {
  const date = parseYearMonth(value)
  return `${MONTH_NAMES_ID[date.getMonth()]} ${date.getFullYear()}`
}

/** Geser bulan "YYYY-MM" sebanyak delta (boleh negatif). */
export function addMonths(value: string, delta: number): string {
  const date = parseYearMonth(value)
  return toYearMonth(new Date(date.getFullYear(), date.getMonth() + delta, 1))
}

/** "YYYY-MM-DD" dari tanggal lokal. */
export function toISODate(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}
