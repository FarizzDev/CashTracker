import { act, fireEvent, renderHook, screen, waitFor } from '@testing-library/react'
import { createElement, type ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import type { Budget } from '../../shared/db'
import { ToastProvider } from '../../shared/ui'
import {
  detectThresholdCrossing,
  overBudgetItems,
  thresholdToast,
  useBudgetAlerts,
  useBudgetThresholdToast,
  type BudgetAlertItem,
  type BudgetAlertsData,
} from './useBudgetAlerts'

const MAKAN = '10000000-0000-4000-8000-000000000001'

function budget(categoryId: string | null, amountIdr: number): Budget {
  return {
    id: `b-${categoryId ?? 'total'}`,
    month: '2026-12',
    categoryId,
    amountIdr,
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
  }
}

function data(overrides: Partial<BudgetAlertsData> = {}): BudgetAlertsData {
  return {
    budgets: [],
    spending: [],
    totalExpense: 0,
    ...overrides,
  }
}

describe('overBudgetItems', () => {
  it('hanya anggaran yang terlewati, dengan selisih lebih', () => {
    const items = overBudgetItems(
      data({
        budgets: [budget(MAKAN, 100000), budget(null, 500000)],
        spending: [{ categoryId: MAKAN, amountIdr: 150000 }],
        totalExpense: 150000,
      }),
    )

    expect(items).toEqual([
      { categoryId: MAKAN, limit: 100000, spent: 150000, over: 50000 },
    ])
  })

  it('tepat 100% belum terlewati, lebih sedikit dari 100% aman', () => {
    expect(
      overBudgetItems(
        data({ budgets: [budget(MAKAN, 100000)], spending: [{ categoryId: MAKAN, amountIdr: 100000 }] }),
      ),
    ).toEqual([])
    expect(
      overBudgetItems(
        data({ budgets: [budget(MAKAN, 100000)], spending: [{ categoryId: MAKAN, amountIdr: 80000 }] }),
      ),
    ).toEqual([])
  })

  it('total bulanan memakai total pengeluaran', () => {
    const items = overBudgetItems(
      data({ budgets: [budget(null, 100000)], totalExpense: 120000 }),
    )
    expect(items).toEqual([
      { categoryId: null, limit: 100000, spent: 120000, over: 20000 },
    ])
  })

  it('tanpa anggaran terlewati: daftar kosong', () => {
    expect(overBudgetItems(data())).toEqual([])
  })
})

describe('useBudgetAlerts', () => {
  it('memuat data bulan dan menandai ada yang terlewati', async () => {
    const load = vi.fn(async () =>
      data({
        budgets: [budget(MAKAN, 100000)],
        spending: [{ categoryId: MAKAN, amountIdr: 120000 }],
      }),
    )

    const { result } = renderHook(() =>
      useBudgetAlerts({ month: '2026-12', load }),
    )

    expect(result.current.hasExceeded).toBe(false)
    await waitFor(() => expect(result.current.hasExceeded).toBe(true))
    expect(load).toHaveBeenCalledWith('2026-12')
    expect(result.current.exceeded).toHaveLength(1)
  })

  it('tidak menandai apa pun ketika semua anggaran aman', async () => {
    const load = vi.fn(async () =>
      data({ budgets: [budget(MAKAN, 100000)], spending: [{ categoryId: MAKAN, amountIdr: 50000 }] }),
    )

    const { result } = renderHook(() =>
      useBudgetAlerts({ month: '2026-12', load }),
    )

    await waitFor(() => expect(result.current.loading).toBe(false))
    expect(result.current.hasExceeded).toBe(false)
    expect(result.current.exceeded).toEqual([])
  })

  it('error dari loader diteruskan', async () => {
    const load = vi.fn(async () => {
      throw new Error('db mati')
    })

    const { result } = renderHook(() =>
      useBudgetAlerts({ month: '2026-12', load }),
    )

    await waitFor(() => expect(result.current.error?.message).toBe('db mati'))
    expect(result.current.hasExceeded).toBe(false)
  })
})

describe('detectThresholdCrossing', () => {
  const item = (categoryId: string | null, spent: number): BudgetAlertItem => ({
    categoryId,
    limit: 100000,
    spent,
    over: Math.max(0, spent - 100000),
  })

  it('mendeteksi anggaran yang BARU terlewati', () => {
    const crossing = detectThresholdCrossing([], [item(MAKAN, 120000)])
    expect(crossing.crossed).toEqual([item(MAKAN, 120000)])
  })

  it('tidak mengulang peringatan untuk yang sudah terlewati sebelumnya', () => {
    const crossing = detectThresholdCrossing(
      [item(MAKAN, 120000)],
      [item(MAKAN, 150000)],
    )
    expect(crossing.crossed).toEqual([])
  })

  it('hanya yang berubah status yang dilaporkan', () => {
    const crossing = detectThresholdCrossing(
      [item(MAKAN, 120000)],
      [item(MAKAN, 150000), item(null, 130000)],
    )
    expect(crossing.crossed).toEqual([item(null, 130000)])
  })
})

describe('thresholdToast', () => {
  it('null bila tidak ada ambang baru', () => {
    expect(thresholdToast({ crossed: [] })).toBeNull()
  })

  it('payload dengan aksi LIHAT', () => {
    const payload = thresholdToast({
      crossed: [
        { categoryId: MAKAN, limit: 100000, spent: 120000, over: 20000 },
      ],
    })
    expect(payload).toEqual({
      message: 'Anggaran terlewati: Kategori',
      actionLabel: 'LIHAT',
    })
  })

  it('total bulanan berlabel khusus dan menghitung jumlah', () => {
    const payload = thresholdToast({
      crossed: [
        { categoryId: null, limit: 100000, spent: 120000, over: 20000 },
        { categoryId: MAKAN, limit: 100000, spent: 120000, over: 20000 },
      ],
    })
    expect(payload).toEqual({
      message: 'Anggaran terlewati: Total bulanan (+1)',
      actionLabel: 'LIHAT',
    })
  })
})

describe('useBudgetThresholdToast', () => {
  const wrapper = ({ children }: { children: ReactNode }) =>
    createElement(ToastProvider, null, children)
  const item = (categoryId: string | null, spent: number): BudgetAlertItem => ({
    categoryId,
    limit: 100000,
    spent,
    over: Math.max(0, spent - 100000),
  })

  it('menampilkan toast LIHAT saat ambang baru terlewati; aksi membuka anggaran', () => {
    const openBudget = vi.fn()
    const { result } = renderHook(() => useBudgetThresholdToast(openBudget), {
      wrapper,
    })

    act(() => result.current([], [item(MAKAN, 120000)]))

    expect(screen.getByRole('status')).toHaveTextContent(
      'Anggaran terlewati: Kategori',
    )
    fireEvent.click(screen.getByRole('button', { name: 'LIHAT' }))
    expect(openBudget).toHaveBeenCalledOnce()
  })

  it('tidak menampilkan toast untuk anggaran yang sudah terlewati', () => {
    const { result } = renderHook(() => useBudgetThresholdToast(vi.fn()), {
      wrapper,
    })

    act(() => result.current([item(MAKAN, 120000)], [item(MAKAN, 150000)]))

    expect(screen.getByRole('status')).toBeEmptyDOMElement()
  })
})
