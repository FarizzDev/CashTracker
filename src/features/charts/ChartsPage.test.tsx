import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { monthKey } from '../../shared/lib/date'
import type { CategoryExpense } from './chartQueries'
import { ChartsPage, type ChartsPageDeps } from './ChartsPage'
import type { ChartQueries } from './chartQueries'

const THIS_MONTH = monthKey(new Date())

function makeDeps(options?: {
  totals?: Record<string, { income: number; expense: number }>
  byCategory?: Record<string, CategoryExpense[]>
}): ChartsPageDeps {
  return {
    chartQueries: {
      totalsByType: vi.fn((month: string) =>
        Promise.resolve(options?.totals?.[month] ?? { income: 0, expense: 0 }),
      ),
      expenseByCategory: vi.fn((month: string) =>
        Promise.resolve(options?.byCategory?.[month] ?? []),
      ),
    } as unknown as ChartQueries,
  }
}

describe('ChartsPage', () => {
  it('dua card: masuk vs keluar dengan selisih, dan per kategori', async () => {
    const deps = makeDeps({
      totals: { [THIS_MONTH]: { income: 500000, expense: 120000 } },
      byCategory: {
        [THIS_MONTH]: [
          {
            categoryId: 'c1',
            categoryName: 'Makan',
            icon: '🍚',
            amountIdr: 100000,
          },
          {
            categoryId: null,
            categoryName: 'Tanpa kategori',
            icon: null,
            amountIdr: 20000,
          },
        ],
      },
    })

    render(<ChartsPage deps={deps} />)

    expect(screen.getByRole('heading', { name: 'Grafik' })).toBeInTheDocument()
    expect(
      await screen.findByRole('heading', { name: 'Masuk vs Keluar' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Selisih Rp 380.000')).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: 'Pengeluaran per kategori' }),
    ).toBeInTheDocument()
    // Ikon ikut di label kategori.
    expect(screen.getByText('🍚 Makan')).toBeInTheDocument()
    expect(screen.getByText('Tanpa kategori')).toBeInTheDocument()
  })

  it('selisih negatif tampil -Rp', async () => {
    const deps = makeDeps({
      totals: { [THIS_MONTH]: { income: 100000, expense: 150000 } },
    })

    render(<ChartsPage deps={deps} />)

    expect(await screen.findByText('Selisih -Rp 50.000')).toBeInTheDocument()
  })

  it('empty state bulan kosong', async () => {
    const deps = makeDeps()

    render(<ChartsPage deps={deps} />)

    expect(
      await screen.findByText('Belum ada data untuk digambar'),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('heading', { name: 'Masuk vs Keluar' }),
    ).not.toBeInTheDocument()
  })

  it('hanya pemasukan: card kategori menampilkan teks kosong', async () => {
    const deps = makeDeps({
      totals: { [THIS_MONTH]: { income: 500000, expense: 0 } },
    })

    render(<ChartsPage deps={deps} />)

    expect(
      await screen.findByText('Belum ada pengeluaran bulan ini'),
    ).toBeInTheDocument()
    expect(screen.getByText('Selisih Rp 500.000')).toBeInTheDocument()
  })

  it('pindah bulan memuat ulang data', async () => {
    const user = userEvent.setup()
    const deps = makeDeps({
      totals: { [THIS_MONTH]: { income: 500000, expense: 0 } },
    })

    render(<ChartsPage deps={deps} />)

    expect(await screen.findByText('Selisih Rp 500.000')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Bulan sebelumnya' }))

    expect(
      await screen.findByText('Belum ada data untuk digambar'),
    ).toBeInTheDocument()
  })
})
