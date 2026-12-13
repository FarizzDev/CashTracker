import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import type { Category, Transaction } from '../../shared/db'
import type { CategoryRepo } from '../categories/categoryRepo'
import type { ListByMonthOptions, TransactionRepo } from './transactionRepo'
import { TransactionsPage } from './TransactionsPage'

const categories: Category[] = [
  {
    id: 'cat-makan',
    name: 'Makan',
    type: 'keluar',
    icon: '🍜',
    isDefault: true,
    archived: false,
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
  },
  {
    id: 'cat-gaji',
    name: 'Gaji',
    type: 'masuk',
    icon: '💼',
    isDefault: true,
    archived: false,
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
  },
  {
    id: 'cat-arsip',
    name: 'Lama',
    type: 'keluar',
    icon: '📦',
    isDefault: false,
    archived: true,
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
  },
]

const allTx: Transaction[] = [
  {
    id: 'tx-keluar',
    type: 'keluar',
    amountIdr: 35000,
    categoryId: 'cat-makan',
    date: '2026-12-13',
    note: 'Nasi goreng',
    createdAt: '2026-12-13T00:00:00.000Z',
    updatedAt: '2026-12-13T00:00:00.000Z',
  },
  {
    id: 'tx-masuk',
    type: 'masuk',
    amountIdr: 500000,
    categoryId: 'cat-gaji',
    date: '2026-12-01',
    note: null,
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
  },
]

function makeDeps(transactionsByMonth: Record<string, Transaction[]> = {}) {
  const listByMonth = vi.fn(async (options: ListByMonthOptions) => {
    const base = transactionsByMonth[options.month] ?? allTx
    return base.filter(
      (tx) =>
        (options.type === undefined || tx.type === options.type) &&
        (options.categoryId === undefined ||
          tx.categoryId === options.categoryId),
    )
  })
  const transactionRepo = { listByMonth } as unknown as TransactionRepo
  const categoryRepo = {
    list: vi.fn(async () => categories),
  } as unknown as CategoryRepo
  return { transactionRepo, categoryRepo, listByMonth }
}

function renderPage(deps: ReturnType<typeof makeDeps>, path = '/transaksi') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/transaksi" element={<TransactionsPage deps={deps} />} />
        <Route path="/transaksi/baru" element={<p>Form transaksi</p>} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('TransactionsPage', () => {
  it('menampilkan daftar dikelompokkan per tanggal dengan header Indonesia', async () => {
    renderPage(makeDeps())

    expect(await screen.findByText(/Nasi goreng/)).toBeInTheDocument()
    expect(screen.getByText('Minggu, 13 Desember 2026')).toBeInTheDocument()
    expect(screen.getByText('Selasa, 1 Desember 2026')).toBeInTheDocument()
  })

  it('chip Masuk/Keluar dan kategori menyaring daftar', async () => {
    const user = userEvent.setup()
    const deps = makeDeps()
    renderPage(deps)

    await screen.findByText(/Nasi goreng/)

    await user.click(screen.getByRole('button', { name: 'Masuk' }))
    expect(await screen.findByText('Gaji')).toBeInTheDocument()
    expect(screen.queryByText(/Nasi goreng/)).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Keluar' }))
    expect(await screen.findByText(/Nasi goreng/)).toBeInTheDocument()

    // Chip kategori aktif -> filter kategori; klik lagi membatalkannya.
    const filters = screen.getByRole('group', { name: 'Filter transaksi' })
    await user.click(within(filters).getByRole('button', { name: /Makan/ }))
    expect(deps.listByMonth).toHaveBeenLastCalledWith(
      expect.objectContaining({ categoryId: 'cat-makan' }),
    )
    await user.click(within(filters).getByRole('button', { name: /Makan/ }))
    expect(deps.listByMonth).toHaveBeenLastCalledWith(
      expect.not.objectContaining({ categoryId: expect.anything() }),
    )
  })

  it('?month= dan ?category= dari URL diterapkan sebagai state awal', async () => {
    const deps = makeDeps()
    renderPage(deps, '/transaksi?month=2026-11&category=cat-gaji')

    expect(await screen.findByText('November 2026')).toBeInTheDocument()
    expect(deps.listByMonth).toHaveBeenLastCalledWith({
      month: '2026-11',
      categoryId: 'cat-gaji',
    })
  })

  it('month tidak valid jatuh ke bulan berjalan', async () => {
    const deps = makeDeps()
    renderPage(deps, '/transaksi?month=bukan-bulan')

    const now = new Date()
    const expected = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
    await screen.findByText(/Nasi goreng/)
    expect(deps.listByMonth).toHaveBeenLastCalledWith({ month: expected })
  })

  it('empty state bila bulan kosong', async () => {
    renderPage(makeDeps({ '2026-10': [] }), '/transaksi?month=2026-10')

    expect(
      await screen.findByText('Belum ada transaksi bulan ini'),
    ).toBeInTheDocument()
  })

  it('kategori terarsip yang difilter lewat URL tetap tampil chip-nya', async () => {
    renderPage(makeDeps(), '/transaksi?category=cat-arsip')

    expect(
      await screen.findByRole('button', { name: /Lama/ }),
    ).toBeInTheDocument()
  })
})
