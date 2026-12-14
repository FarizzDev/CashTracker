import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import { monthKey } from '../../shared/lib/date'
import type { CategoryExpense } from './chartQueries'
import { ChartsPage, type ChartsPageDeps } from './ChartsPage'
import type { ChartQueries } from './chartQueries'

const THIS_MONTH = monthKey(new Date())
const LAST_MONTH = (() => {
  const now = new Date()
  const previous = new Date(now.getFullYear(), now.getMonth() - 1, 1)
  return monthKey(previous)
})()

function makeDeps(options?: {
  totals?: Record<string, { income: number; expense: number }>
  byCategory?: Record<string, CategoryExpense[]>
  incomeByCategory?: Record<string, CategoryExpense[]>
}): ChartsPageDeps {
  return {
    chartQueries: {
      totalsByType: vi.fn((month: string) =>
        Promise.resolve(options?.totals?.[month] ?? { income: 0, expense: 0 }),
      ),
      expenseByCategory: vi.fn((month: string) =>
        Promise.resolve(options?.byCategory?.[month] ?? []),
      ),
      incomeByCategory: vi.fn((month: string) =>
        Promise.resolve(options?.incomeByCategory?.[month] ?? []),
      ),
    } as unknown as ChartQueries,
  }
}

/** Menampilkan lokasi saat ini supaya test drill-down bisa memeriksa query. */
function LocationProbe() {
  const location = useLocation()
  return (
    <p data-testid="location">
      {location.pathname}
      {location.search}
    </p>
  )
}

function renderPage(deps: ChartsPageDeps) {
  return render(
    <MemoryRouter initialEntries={['/grafik']}>
      <Routes>
        <Route
          path="/grafik"
          element={
            <>
              <ChartsPage deps={deps} />
              <LocationProbe />
            </>
          }
        />
        <Route path="/transaksi" element={<LocationProbe />} />
      </Routes>
    </MemoryRouter>,
  )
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

    renderPage(deps)

    expect(screen.getByRole('heading', { name: 'Grafik' })).toBeInTheDocument()
    expect(
      await screen.findByRole('heading', { name: 'Masuk vs Keluar' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Selisih Rp 380.000')).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: 'Pengeluaran per kategori' }),
    ).toBeInTheDocument()
    // Kartu kategori donat: nama kategori (ikon terpisah di lingkaran).
    expect(screen.getByText('Makan')).toBeInTheDocument()
    expect(screen.getByText('Tanpa kategori')).toBeInTheDocument()
  })

  it('selisih negatif tampil -Rp', async () => {
    const deps = makeDeps({
      totals: { [THIS_MONTH]: { income: 100000, expense: 150000 } },
    })

    renderPage(deps)

    expect(await screen.findByText('Selisih -Rp 50.000')).toBeInTheDocument()
  })

  it('empty state bulan kosong', async () => {
    const deps = makeDeps()

    renderPage(deps)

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

    renderPage(deps)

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

    renderPage(deps)

    expect(await screen.findByText('Selisih Rp 500.000')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Bulan sebelumnya' }))

    expect(
      await screen.findByText('Belum ada data untuk digambar'),
    ).toBeInTheDocument()
  })

  it('kartu perbandingan: delta naik dihitung dari bulan lalu', async () => {
    const deps = makeDeps({
      totals: {
        [THIS_MONTH]: { income: 0, expense: 112000 },
        [LAST_MONTH]: { income: 0, expense: 100000 },
      },
    })

    renderPage(deps)

    expect(
      await screen.findByRole('heading', { name: 'Dibanding bulan lalu' }),
    ).toBeInTheDocument()
    expect(screen.getByText('naik 12% dari bulan lalu')).toBeInTheDocument()
  })

  it('kartu perbandingan: delta turun', async () => {
    const deps = makeDeps({
      totals: {
        [THIS_MONTH]: { income: 0, expense: 80000 },
        [LAST_MONTH]: { income: 0, expense: 100000 },
      },
    })

    renderPage(deps)

    expect(
      await screen.findByText('turun 20% dari bulan lalu'),
    ).toBeInTheDocument()
  })

  it('kartu perbandingan disembunyikan bila bulan lalu kosong', async () => {
    const deps = makeDeps({
      totals: { [THIS_MONTH]: { income: 500000, expense: 120000 } },
    })

    renderPage(deps)

    await screen.findByRole('heading', { name: 'Masuk vs Keluar' })
    expect(
      screen.queryByRole('heading', { name: 'Dibanding bulan lalu' }),
    ).not.toBeInTheDocument()
    expect(screen.queryByText(/dari bulan lalu$/)).not.toBeInTheDocument()
  })

  it('tampilan daftar memuat semua angka grafik sebagai teks', async () => {
    const user = userEvent.setup()
    const deps = makeDeps({
      totals: {
        [THIS_MONTH]: { income: 500000, expense: 120000 },
        [LAST_MONTH]: { income: 0, expense: 100000 },
      },
      byCategory: {
        [THIS_MONTH]: [
          {
            categoryId: 'c1',
            categoryName: 'Makan',
            icon: '🍚',
            amountIdr: 100000,
          },
          {
            categoryId: 'c2',
            categoryName: 'Transport',
            icon: '🚌',
            amountIdr: 20000,
          },
        ],
      },
    })

    const { container } = renderPage(deps)
    await screen.findByRole('heading', { name: 'Masuk vs Keluar' })

    await user.click(
      screen.getByRole('button', { name: 'Lihat sebagai daftar' }),
    )

    const rows = Array.from(
      container.querySelectorAll('.charts-page__list-row'),
    ).map((row) => row.textContent)
    // Semua angka grafik batang tertulis lengkap: nilai, persen, pembanding.
    expect(rows).toEqual([
      'MasukRp 500.000 (81%)',
      'KeluarRp 120.000 (19%)',
      'KeluarBulan ini: Rp 120.000 (55%) · Bulan lalu: Rp 100.000 (45%)',
    ])
    // Tombol kembali ke grafik.
    await user.click(
      screen.getByRole('button', { name: 'Lihat sebagai grafik' }),
    )
    expect(
      screen.getByRole('button', { name: 'Lihat sebagai daftar' }),
    ).toBeInTheDocument()
  })

  it('ketuk batang kategori membuka Daftar Transaksi dengan category dan month', async () => {
    const user = userEvent.setup()
    const deps = makeDeps({
      totals: { [THIS_MONTH]: { income: 0, expense: 120000 } },
      byCategory: {
        [THIS_MONTH]: [
          {
            categoryId: 'c1',
            categoryName: 'Makan',
            icon: '🍚',
            amountIdr: 100000,
          },
        ],
      },
    })

    renderPage(deps)
    await screen.findByRole('heading', { name: 'Pengeluaran per kategori' })

    await user.click(screen.getByRole('button', { name: /Makan/ }))

    expect(await screen.findByTestId('location')).toHaveTextContent(
      `/transaksi?month=${THIS_MONTH}&category=c1`,
    )
  })

  it('drill-down transaksi tanpa kategori memakai param khusus', async () => {
    const user = userEvent.setup()
    const deps = makeDeps({
      totals: { [THIS_MONTH]: { income: 0, expense: 20000 } },
      byCategory: {
        [THIS_MONTH]: [
          {
            categoryId: null,
            categoryName: 'Tanpa kategori',
            icon: null,
            amountIdr: 20000,
          },
        ],
      },
    })

    renderPage(deps)
    await screen.findByRole('heading', { name: 'Pengeluaran per kategori' })

    await user.click(screen.getByRole('button', { name: /Tanpa kategori/ }))

    expect(await screen.findByTestId('location')).toHaveTextContent(
      `/transaksi?month=${THIS_MONTH}&category=tanpa`,
    )
  })

  it('drill-down memakai bulan yang sedang dilihat', async () => {
    const user = userEvent.setup()
    const deps = makeDeps({
      totals: { [LAST_MONTH]: { income: 0, expense: 30000 } },
      byCategory: {
        [LAST_MONTH]: [
          {
            categoryId: 'c9',
            categoryName: 'Jajan',
            icon: null,
            amountIdr: 30000,
          },
        ],
      },
    })

    renderPage(deps)
    // Bulan ini kosong: tunggu empty state, lalu pindah ke bulan lalu.
    await screen.findByText('Belum ada data untuk digambar')
    await user.click(screen.getByRole('button', { name: 'Bulan sebelumnya' }))
    await screen.findByText('Jajan')

    await user.click(screen.getByRole('button', { name: /Jajan/ }))

    expect(await screen.findByTestId('location')).toHaveTextContent(
      `/transaksi?month=${LAST_MONTH}&category=c9`,
    )
  })
})
