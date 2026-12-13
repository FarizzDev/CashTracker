import { describe, expect, it } from 'vitest'
import {
  MAX_RUPIAH_DIGITS,
  formatRupiah,
  formatThousands,
  parseRupiah,
} from './money'

describe('formatThousands', () => {
  it.each([
    [0, '0'],
    [999, '999'],
    [1000, '1.000'],
    [35000, '35.000'],
    [1234567, '1.234.567'],
    [5000000, '5.000.000'],
  ])('%i → %s', (input, expected) => {
    expect(formatThousands(input)).toBe(expected)
  })

  it('menolak nilai yang bukan integer tak negatif', () => {
    expect(formatThousands(1.5)).toBe('')
    expect(formatThousands(-1)).toBe('')
    expect(formatThousands(Number.NaN)).toBe('')
  })
})

describe('parseRupiah', () => {
  it('membaca angka berformat titik', () => {
    expect(parseRupiah('1.234.567')).toBe(1234567)
    expect(parseRupiah('Rp 35.000')).toBe(35000)
  })

  it('kosong atau tanpa digit → null', () => {
    expect(parseRupiah('')).toBeNull()
    expect(parseRupiah('abc')).toBeNull()
    expect(parseRupiah('. ,')).toBeNull()
  })

  it('membuang nol di depan', () => {
    expect(parseRupiah('007')).toBe(7)
    expect(parseRupiah('0')).toBe(0)
  })

  it('membatasi jumlah digit', () => {
    const result = parseRupiah('9'.repeat(MAX_RUPIAH_DIGITS + 5))
    expect(String(result)).toHaveLength(MAX_RUPIAH_DIGITS)
    expect(Number.isSafeInteger(result)).toBe(true)
  })
})

describe('formatRupiah', () => {
  it.each([
    [0, 'Rp 0'],
    [35000, 'Rp 35.000'],
    [1234567, 'Rp 1.234.567'],
    [-35000, '-Rp 35.000'],
    [-1, '-Rp 1'],
  ])('%i → %s', (input, expected) => {
    expect(formatRupiah(input)).toBe(expected)
  })

  it('menolak nilai yang bukan integer aman', () => {
    expect(formatRupiah(1.5)).toBe('')
    expect(formatRupiah(Number.NaN)).toBe('')
  })
})
