/** Nama bulan Indonesia, indeks 0 = Januari. */
const MONTH_NAMES = [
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

const MONTH_KEY = /^(\d+)-(\d{2})$/

function pad2(value: number): string {
  return String(value).padStart(2, '0')
}

/** 'YYYY-MM' → { year, month } dengan month 0-based. Melempar bila tidak valid. */
function parseMonthKey(key: string): { year: number; month: number } {
  const match = MONTH_KEY.exec(key)
  if (!match) throw new Error(`monthKey tidak valid: ${key}`)
  const month = Number(match[2]) - 1
  if (month < 0 || month > 11) throw new Error(`monthKey tidak valid: ${key}`)
  return { year: Number(match[1]), month }
}

function toMonthKey(year: number, month: number): string {
  return `${year}-${pad2(month + 1)}`
}

/** Jumlah hari dalam bulan (month 0-based), tahan leap year dan tahun besar. */
function daysInMonth(year: number, month: number): number {
  const date = new Date(0)
  date.setFullYear(year, month + 1, 0)
  return date.getDate()
}

function toDateString(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`
}

/** Date → 'YYYY-MM' memakai waktu lokal. */
export function monthKey(date: Date): string {
  return toMonthKey(date.getFullYear(), date.getMonth())
}

/** 'YYYY-MM' → rentang tanggal inklusif { start, end } dalam 'YYYY-MM-DD'. */
export function monthRange(key: string): { start: string; end: string } {
  const { year, month } = parseMonthKey(key)
  const prefix = toMonthKey(year, month)
  return {
    start: `${prefix}-01`,
    end: `${prefix}-${pad2(daysInMonth(year, month))}`,
  }
}

/** Geser bulan sebanyak n (boleh negatif), aman melewati batas tahun. */
export function addMonths(key: string, n: number): string {
  if (!Number.isInteger(n)) throw new Error(`n harus integer: ${n}`)
  const { year, month } = parseMonthKey(key)
  const total = year * 12 + month + n
  const nextYear = Math.floor(total / 12)
  return toMonthKey(nextYear, total - nextYear * 12)
}

/** Tanggal lokal hari ini dalam 'YYYY-MM-DD'. */
export function today(): string {
  return toDateString(new Date())
}

/** 'YYYY-MM' → label Indonesia, mis. '2026-12' → 'Desember 2026'. */
export function monthLabel(key: string): string {
  const { year, month } = parseMonthKey(key)
  return `${MONTH_NAMES[month]} ${year}`
}
