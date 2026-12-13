import { afterEach, describe, expect, it, vi } from 'vitest'
import { addMonths, monthKey, monthLabel, monthRange, today } from './date'

describe('monthKey', () => {
  it.each([
    [new Date(2026, 11, 15), '2026-12'],
    [new Date(2026, 0, 1), '2026-01'],
    [new Date(2024, 1, 29), '2024-02'],
    [new Date(9999, 0, 1), '9999-01'],
  ])('%s → %s', (input, expected) => {
    expect(monthKey(input)).toBe(expected)
  })

  it('memakai waktu lokal, bukan UTC', () => {
    const date = new Date(2026, 11, 31, 23, 59, 59)
    expect(monthKey(date)).toBe('2026-12')
  })
})

describe('monthRange', () => {
  it.each([
    ['2026-12', { start: '2026-12-01', end: '2026-12-31' }],
    ['2026-01', { start: '2026-01-01', end: '2026-01-31' }],
    ['2026-04', { start: '2026-04-01', end: '2026-04-30' }],
    ['2024-02', { start: '2024-02-01', end: '2024-02-29' }],
    ['2023-02', { start: '2023-02-01', end: '2023-02-28' }],
    ['2000-02', { start: '2000-02-01', end: '2000-02-29' }],
    ['2100-02', { start: '2100-02-01', end: '2100-02-28' }],
    ['9999-12', { start: '9999-12-01', end: '9999-12-31' }],
  ])('%s', (key, expected) => {
    expect(monthRange(key)).toEqual(expected)
  })

  it('menolak monthKey tidak valid', () => {
    expect(() => monthRange('2026-13')).toThrow()
    expect(() => monthRange('2026-1')).toThrow()
    expect(() => monthRange('')).toThrow()
  })
})

describe('addMonths', () => {
  it.each([
    ['2026-12', 1, '2027-01'],
    ['2026-01', -1, '2025-12'],
    ['2026-06', 0, '2026-06'],
    ['2026-01', 12, '2027-01'],
    ['2026-12', -12, '2025-12'],
    ['2026-06', -18, '2024-12'],
    ['2026-06', 18, '2027-12'],
    ['2024-02', 1, '2024-03'],
    ['2026-03', -25, '2024-02'],
    ['9999-12', 1, '10000-01'],
  ])('%s + %i → %s', (key, n, expected) => {
    expect(addMonths(key, n)).toBe(expected)
  })

  it('menolak n bukan integer', () => {
    expect(() => addMonths('2026-01', 1.5)).toThrow()
  })

  it('bolak-balik kembali ke bulan semula', () => {
    for (let n = -30; n <= 30; n++) {
      expect(addMonths(addMonths('2026-07', n), -n)).toBe('2026-07')
    }
  })
})

describe('today', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('berformat YYYY-MM-DD', () => {
    expect(today()).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  })

  it('mengikuti jam sistem lokal', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 11, 31, 23, 30))
    expect(today()).toBe('2026-12-31')
  })

  it('memadkan bulan dan tanggal satu digit', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 0, 5, 0, 1))
    expect(today()).toBe('2026-01-05')
  })
})

describe('monthLabel', () => {
  it.each([
    ['2026-12', 'Desember 2026'],
    ['2026-01', 'Januari 2026'],
    ['2024-02', 'Februari 2024'],
    ['2026-08', 'Agustus 2026'],
  ])('%s → %s', (key, expected) => {
    expect(monthLabel(key)).toBe(expected)
  })
})
