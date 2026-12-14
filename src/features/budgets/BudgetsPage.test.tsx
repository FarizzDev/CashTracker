import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { Budget, Category } from '../../shared/db/types'
import { monthKey } from '../../shared/lib/date'
import type { CategoryRepo } from '../categories/categoryRepo'
import { BudgetsPage, type BudgetsPageDeps } from './BudgetsPage'
import type { BudgetRepo } from './budgetRepo'
import type { BudgetQueries } from './budgetStatus'

const THIS_MONTH = monthKey(new Date())
const PREVIOUS_MONTH = (() => {
  const [y, m] = THIS_MONTH.split('-').map(Number)
  return m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, '0')}`
})()

function budget(
  id: string,
  month: string,
  categoryId: string | null,
  amountIdr: number,
): Budget {
  return {
    id,
    month,
    categoryId,
    amountIdr,
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
  }
}

function category(id: string, name: string, icon: string | null): Category {
  return {
    id,
    name,
    type: 'keluar',
    icon,
    isDefault: true,
    archived: false,
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
  }
}

const MAKAN = '10000000-0000-4000-8000-000000000001'
const TRANSPORT = '10000000-0000-4000-8000-000000000002'

function makeDeps(options?: {
  budgets?: Record<string, Budget[]>
  spending?: Record<string, { categoryId: string | null; amountIdr: number }[]>
  totals?: Record<string, number>
}): BudgetsPageDeps {
  const budgets = options?.budgets ?? {}
  const spending = options?.spending ?? {}
  const totals = options?.totals ?? {}
  return {
    budgetRepo: {
      listByMonth: vi.fn((month: string) =>
        Promise.resolve(budgets[month] ?? []),
      ),
    } as unknown as BudgetRepo,
    budgetQueries: {
      spentByCategory: vi.fn((month: string) =>
        Promise.resolve(spending[month] ?? []),
      ),
      totalExpense: vi.fn((month: string) =>
        Promise.resolve(totals[month] ?? 0),
      ),
    } as unknown as BudgetQueries,
    categoryRepo: {
      list: vi.fn(() =>
        Promise.resolve([
          category(MAKAN, 'Makan', '🍚'),
          category(TRANSPORT, 'Transport', '🚌'),
        ]),
      ),
    } as unknown as CategoryRepo,
  }
}

describe('BudgetsPage', () => {
  it('heading tampil segera, lalu total dan per kategori urut persen desc', async () => {
    const deps = makeDeps({
      budgets: {
        [THIS_MONTH]: [
          budget('b-total', THIS_MONTH, null, 1000000),
          budget('b-makan', THIS_MONTH, MAKAN, 100000),
          budget('b-transport', THIS_MONTH, TRANSPORT, 500000),
        ],
      },
      spending: {
        [THIS_MONTH]: [
          { categoryId: MAKAN, amountIdr: 90000 },
          { categoryId: TRANSPORT, amountIdr: 100000 },
        ],
      },
      totals: { [THIS_MONTH]: 190000 },
    })

    render(<BudgetsPage deps={deps} />)

    // Heading langsung ada walau data belum selesai dimuat.
    expect(
      screen.getByRole('heading', { name: 'Anggaran' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Memuat…')).toBeInTheDocument()

    expect(await screen.findByText('Total bulanan')).toBeInTheDocument()
    expect(
      screen.getByText('Rp 190.000 dari Rp 1.000.000 · 19%'),
    ).toBeInTheDocument()

    // Makan 90% > Transport 20%, jadi Makan lebih dulu.
    const names = await waitFor(() => {
      const bars = screen.getAllByRole('progressbar')
      const result = bars.map((bar) => bar.getAttribute('aria-label'))
      expect(result).toHaveLength(3)
      return result
    })
    expect(names).toEqual([
      'Total bulanan, 19% terpakai',
      'Makan, 90% terpakai',
      'Transport, 20% terpakai',
    ])
  })

  it('per kategori tanpa total menampilkan total pengeluaran dan catatan', async () => {
    const deps = makeDeps({
      budgets: {
        [THIS_MONTH]: [budget('b-makan', THIS_MONTH, MAKAN, 100000)],
      },
      spending: {
        [THIS_MONTH]: [{ categoryId: MAKAN, amountIdr: 40000 }],
      },
      totals: { [THIS_MONTH]: 40000 },
    })

    render(<BudgetsPage deps={deps} />)

    expect(
      await screen.findByText('Total pengeluaran bulan ini Rp 40.000'),
    ).toBeInTheDocument()
    expect(screen.getByText('Belum ada anggaran total')).toBeInTheDocument()
    expect(screen.getByRole('progressbar')).toHaveAttribute(
      'aria-label',
      'Makan, 40% terpakai',
    )
  })

  it('empty state bila belum ada anggaran, tombol atur membuka form', async () => {
    const deps = makeDeps()

    render(<BudgetsPage deps={deps} />)

    expect(await screen.findByText('Belum ada anggaran')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Atur anggaran' })).toBeEnabled()
  })

  it('pindah bulan memuat ulang data', async () => {
    const user = userEvent.setup()
    const deps = makeDeps({
      budgets: {
        [THIS_MONTH]: [budget('b-total', THIS_MONTH, null, 1000000)],
        [PREVIOUS_MONTH]: [
          budget('b-total-prev', PREVIOUS_MONTH, null, 500000),
        ],
      },
      totals: { [THIS_MONTH]: 100000, [PREVIOUS_MONTH]: 250000 },
    })

    render(<BudgetsPage deps={deps} />)

    expect(
      await screen.findByText('Rp 100.000 dari Rp 1.000.000 · 10%'),
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Bulan sebelumnya' }))

    expect(
      await screen.findByText('Rp 250.000 dari Rp 500.000 · 50%'),
    ).toBeInTheDocument()
    expect(deps.budgetRepo.listByMonth).toHaveBeenCalledWith(PREVIOUS_MONTH)
  })

  it('error menampilkan alert dan tombol coba lagi memuat ulang', async () => {
    const user = userEvent.setup()
    const deps = makeDeps()
    const listByMonth = deps.budgetRepo.listByMonth as unknown as ReturnType<
      typeof vi.fn
    >
    listByMonth.mockRejectedValueOnce(new Error('boom'))

    render(<BudgetsPage deps={deps} />)

    expect(await screen.findByText('Gagal memuat data.')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Coba lagi' }))

    expect(await screen.findByText('Belum ada anggaran')).toBeInTheDocument()
  })
})
