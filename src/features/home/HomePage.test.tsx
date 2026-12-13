import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import type { Category, Transaction } from '../../shared/db'
import type { CategoryRepo } from '../categories/categoryRepo'
import type { TransactionRepo } from '../transactions/transactionRepo'
import type { BudgetRepo } from '../budgets/budgetRepo'
import type { BudgetQueries } from '../budgets/budgetStatus'
import { HomePage } from './HomePage'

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
]

function makeTx(id: string, note: string | null): Transaction {
  return {
    id,
    type: 'keluar',
    amountIdr: 35000,
    categoryId: 'cat-makan',
    date: '2026-12-13',
    note,
    createdAt: '2026-12-13T00:00:00.000Z',
    updatedAt: '2026-12-13T00:00:00.000Z',
  }
}

function makeDeps(latest: Transaction[]) {
  const transactionRepo = {
    summaryForMonth: vi.fn(async () => ({
      income: 100000,
      expense: 35000,
      balance: 65000,
    })),
    latest: vi.fn(async () => latest),
  } as unknown as TransactionRepo
  const categoryRepo = {
    list: vi.fn(async () => categories),
  } as unknown as CategoryRepo
  return { transactionRepo, categoryRepo }
}

function renderHome(deps: ReturnType<typeof makeDeps>) {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <Routes>
        <Route path="/" element={<HomePage deps={deps} />} />
        <Route path="/transaksi" element={<p>Halaman transaksi</p>} />
        <Route path="/transaksi/baru" element={<p>Form transaksi</p>} />
        <Route path="/anggaran" element={<p>Halaman anggaran</p>} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('HomePage', () => {
  it('menampilkan ringkasan bulan ini dan transaksi terbaru', async () => {
    renderHome(makeDeps([makeTx('tx1', 'Nasi goreng')]))

    expect(await screen.findByText('Rp 65.000')).toBeInTheDocument()
    expect(screen.getByText('Saldo bulan ini')).toBeInTheDocument()
    expect(screen.getByText('Rp 100.000')).toBeInTheDocument()
    expect(screen.getByText('Rp 35.000')).toBeInTheDocument()
    expect(screen.getByText(/Nasi goreng/)).toBeInTheDocument()
  })

  it('kosong: empty state dengan tombol catat transaksi pertama -> form', async () => {
    const user = userEvent.setup()
    renderHome(makeDeps([]))

    expect(await screen.findByText('Belum ada transaksi')).toBeInTheDocument()
    // Kartu ringkasan tetap tampil walau kosong.
    expect(screen.getByText('Saldo bulan ini')).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Lihat semua' }),
    ).not.toBeInTheDocument()

    await user.click(
      screen.getByRole('button', { name: 'Catat transaksi pertama' }),
    )
    expect(screen.getByText('Form transaksi')).toBeInTheDocument()
  })

  it('tombol Lihat semua membuka daftar transaksi', async () => {
    const user = userEvent.setup()
    renderHome(makeDeps([makeTx('tx1', null)]))

    await user.click(await screen.findByRole('button', { name: 'Lihat semua' }))
    expect(screen.getByText('Halaman transaksi')).toBeInTheDocument()
  })

  it('anggaran terlewati: Alert di Beranda, LIHAT membuka anggaran', async () => {
    const user = userEvent.setup()
    const deps = {
      ...makeDeps([makeTx('tx1', null)]),
      budgetRepo: {
        listByMonth: vi.fn(async () => [
          {
            id: 'bud-1',
            month: '2026-12',
            categoryId: 'cat-makan',
            amountIdr: 30000,
            createdAt: '2026-12-01T00:00:00.000Z',
            updatedAt: '2026-12-01T00:00:00.000Z',
          },
        ]),
      } as unknown as BudgetRepo,
      budgetQueries: {
        spentByCategory: vi.fn(async () => [
          { categoryId: 'cat-makan', amountIdr: 35000 },
        ]),
        totalExpense: vi.fn(async () => 35000),
      } as unknown as BudgetQueries,
    }
    renderHome(deps)

    expect(
      await screen.findByText(/Anggaran Makan terlewati Rp 5\.000\./),
    ).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'LIHAT' }))
    expect(screen.getByText('Halaman anggaran')).toBeInTheDocument()
  })

  it('mengetuk item membuka form ubah dengan id transaksi', async () => {
    const user = userEvent.setup()
    renderHome(makeDeps([makeTx('tx1', null)]))

    await user.click(await screen.findByRole('button', { name: /Makan/ }))
    expect(screen.getByText('Form transaksi')).toBeInTheDocument()
  })
})
