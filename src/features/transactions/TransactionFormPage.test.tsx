import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import type { Category, Transaction } from '../../shared/db'
import { ToastProvider } from '../../shared/ui'
import type { CategoryRepo } from '../categories/categoryRepo'
import type { BudgetRepo } from '../budgets/budgetRepo'
import type { BudgetQueries } from '../budgets/budgetStatus'
import type {
  CreateTransactionInput,
  TransactionRepo,
  UpdateTransactionInput,
} from './transactionRepo'
import { TransactionFormPage } from './TransactionFormPage'

function makeCategory(overrides: Partial<Category> = {}): Category {
  return {
    id: 'cat-makan',
    name: 'Makan',
    type: 'keluar',
    icon: '🍜',
    isDefault: true,
    archived: false,
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
    ...overrides,
  }
}

function makeTx(overrides: Partial<Transaction> = {}): Transaction {
  return {
    id: 'tx-1',
    type: 'keluar',
    amountIdr: 35000,
    categoryId: 'cat-makan',
    date: '2026-12-10',
    note: 'Makan siang',
    createdAt: '2026-12-10T00:00:00.000Z',
    updatedAt: '2026-12-10T00:00:00.000Z',
    ...overrides,
  }
}

interface FakeRepos {
  transactionRepo: TransactionRepo
  categoryRepo: CategoryRepo
  items: Map<string, Transaction>
  create: ReturnType<typeof vi.fn>
  update: ReturnType<typeof vi.fn>
  remove: ReturnType<typeof vi.fn>
  restore: ReturnType<typeof vi.fn>
}

function makeRepos(seed: Transaction[] = []): FakeRepos {
  const items = new Map(seed.map((tx) => [tx.id, tx]))
  let seq = 0

  const create = vi.fn(async (input: CreateTransactionInput) => {
    const tx: Transaction = {
      id: `tx-new-${++seq}`,
      type: input.type,
      amountIdr: input.amountIdr,
      categoryId: input.categoryId ?? null,
      date: input.date,
      note: input.note ?? null,
      createdAt: '2026-12-14T00:00:00.000Z',
      updatedAt: '2026-12-14T00:00:00.000Z',
    }
    items.set(tx.id, tx)
    return tx
  })
  const update = vi.fn(async (id: string, patch: UpdateTransactionInput) => {
    const current = items.get(id)
    if (!current) throw new Error(`Transaksi tidak ditemukan: ${id}`)
    const next = { ...current, ...patch, updatedAt: '2026-12-14T00:00:00.000Z' }
    items.set(id, next)
    return next
  })
  const remove = vi.fn(async (id: string) => items.delete(id))
  const restore = vi.fn(async (tx: Transaction) => {
    items.set(tx.id, tx)
    return tx
  })

  const transactionRepo: TransactionRepo = {
    create,
    update,
    remove,
    restore,
    getById: async (id) => items.get(id) ?? null,
    latest: async (n) => [...items.values()].slice(0, n),
    listByMonth: async () => [...items.values()],
    summaryForMonth: async () => ({ income: 0, expense: 0, balance: 0 }),
  }
  const categoryRepo = {
    list: vi.fn(async () => [
      makeCategory(),
      makeCategory({ id: 'cat-gaji', name: 'Gaji', type: 'masuk', icon: '💼' }),
    ]),
  } as unknown as CategoryRepo

  return { transactionRepo, categoryRepo, items, create, update, remove, restore }
}

function Origin() {
  const location = useLocation()
  return <p>Layar asal {location.pathname}</p>
}

function renderForm(
  repos: FakeRepos,
  path = '/transaksi/baru',
  budget?: { budgetRepo: BudgetRepo; budgetQueries: BudgetQueries },
) {
  return render(
    <ToastProvider>
      <MemoryRouter initialEntries={['/', path]} initialIndex={1}>
        <Routes>
          <Route path="/" element={<Origin />} />
          <Route path="/anggaran" element={<p>Halaman anggaran</p>} />
          <Route
            path="/transaksi/baru"
            element={
              <TransactionFormPage
                deps={{
                  transactionRepo: repos.transactionRepo,
                  categoryRepo: repos.categoryRepo,
                  ...budget,
                }}
              />
            }
          />
        </Routes>
      </MemoryRouter>
    </ToastProvider>,
  )
}

const amountInput = () => screen.getByLabelText('Nominal (Rp)')
const categoryGroup = () => screen.getByRole('group', { name: 'Kategori' })

describe('TransactionFormPage', () => {
  it('validasi: nominal kosong dan kategori belum dipilih menampilkan field error', async () => {
    const user = userEvent.setup()
    const repos = makeRepos()
    renderForm(repos)

    await user.click(screen.getByRole('button', { name: 'Simpan' }))

    expect(
      await screen.findByText('Nominal harus lebih dari 0.'),
    ).toBeInTheDocument()
    expect(screen.getByText('Pilih kategori dulu.')).toBeInTheDocument()
    expect(repos.create).not.toHaveBeenCalled()
  })

  it('simpan membuat transaksi baru lalu kembali ke layar asal dengan Toast', async () => {
    const user = userEvent.setup()
    const repos = makeRepos()
    renderForm(repos)

    await user.type(amountInput(), '35000')
    await user.click(
      within(categoryGroup()).getByRole('button', { name: /Makan/ }),
    )
    await user.click(screen.getByRole('button', { name: 'Simpan' }))

    expect(repos.create).toHaveBeenCalledOnce()
    expect(repos.create.mock.calls[0][0]).toMatchObject({
      type: 'keluar',
      amountIdr: 35000,
      categoryId: 'cat-makan',
      note: null,
    })
    expect(await screen.findByText('Layar asal /')).toBeInTheDocument()
    expect(screen.getByText('Transaksi disimpan')).toBeInTheDocument()
  })

  it('simpan yang baru melewati anggaran menampilkan toast LIHAT', async () => {
    const user = userEvent.setup()
    const repos = makeRepos()
    const spent = () =>
      [...repos.items.values()]
        .filter((tx) => tx.type === 'keluar')
        .reduce((sum, tx) => sum + tx.amountIdr, 0)
    renderForm(repos, '/transaksi/baru', {
      budgetRepo: {
        listByMonth: vi.fn(async (month: string) => [
          {
            id: 'bud-1',
            month,
            categoryId: 'cat-makan',
            amountIdr: 30000,
            createdAt: '2026-12-01T00:00:00.000Z',
            updatedAt: '2026-12-01T00:00:00.000Z',
          },
        ]),
      } as unknown as BudgetRepo,
      budgetQueries: {
        spentByCategory: vi.fn(async () =>
          spent() > 0 ? [{ categoryId: 'cat-makan', amountIdr: spent() }] : [],
        ),
        totalExpense: vi.fn(async () => spent()),
      } as unknown as BudgetQueries,
    })

    await user.type(amountInput(), '35000')
    await user.click(
      within(categoryGroup()).getByRole('button', { name: /Makan/ }),
    )
    await user.click(screen.getByRole('button', { name: 'Simpan' }))

    expect(
      await screen.findByText('Anggaran terlewati: Kategori'),
    ).toBeInTheDocument()
    expect(screen.queryByText('Transaksi disimpan')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'LIHAT' }))
    expect(screen.getByText('Halaman anggaran')).toBeInTheDocument()
  })

  it('mode ubah memuat data lama dan menyimpan ke record yang sama', async () => {
    const user = userEvent.setup()
    const repos = makeRepos([makeTx()])
    renderForm(repos, '/transaksi/baru?id=tx-1')

    expect(await screen.findByDisplayValue('35.000')).toBeInTheDocument()
    expect(
      screen.getByRole('radio', { name: /Pengeluaran/ }),
    ).toHaveAttribute('aria-checked', 'true')

    const input = amountInput()
    await user.clear(input)
    await user.type(input, '50000')
    await user.click(screen.getByRole('button', { name: 'Simpan' }))

    expect(repos.update).toHaveBeenCalledWith(
      'tx-1',
      expect.objectContaining({ amountIdr: 50000 }),
    )
    expect(repos.create).not.toHaveBeenCalled()
    expect(repos.items.get('tx-1')?.amountIdr).toBe(50000)
    expect(screen.getByText('Transaksi disimpan')).toBeInTheDocument()
  })

  it('hapus dengan konfirmasi lalu BATALKAN memulihkan transaksi dengan id sama', async () => {
    const user = userEvent.setup()
    const repos = makeRepos([makeTx()])
    renderForm(repos, '/transaksi/baru?id=tx-1')

    await screen.findByDisplayValue('35.000')
    await user.click(screen.getByRole('button', { name: 'Hapus transaksi' }))

    const dialog = await screen.findByRole('alertdialog')
    await user.click(within(dialog).getByRole('button', { name: 'Hapus' }))

    expect(repos.remove).toHaveBeenCalledWith('tx-1')
    expect(repos.items.has('tx-1')).toBe(false)
    expect(await screen.findByText('Transaksi dihapus')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'BATALKAN' }))

    expect(repos.restore).toHaveBeenCalledOnce()
    expect(repos.restore.mock.calls[0][0]).toMatchObject({ id: 'tx-1' })
    expect(repos.items.get('tx-1')).toMatchObject({ id: 'tx-1', amountIdr: 35000 })
  })

  it('chip Semua membuka BottomSheet daftar kategori', async () => {
    const user = userEvent.setup()
    const repos = makeRepos()
    renderForm(repos)

    await user.click(
      within(categoryGroup()).getByRole('button', { name: 'Semua' }),
    )

    const sheet = await screen.findByRole('dialog')
    expect(within(sheet).getByText('Pilih kategori')).toBeInTheDocument()
    expect(within(sheet).getByRole('button', { name: /Makan/ })).toBeInTheDocument()
  })

  it('urutan chip beku saat dipilih: chip terpilih tidak meloncat ke depan', async () => {
    const user = userEvent.setup()
    // Transaksi terbaru memakai cat-gaji... tapi tipe keluar: pakai cat-makan.
    // Seed: "Makan" terbaru, jadi urutan awal Makan lalu Belanja.
    const repos = makeRepos([
      makeTx({ id: 'tx-1', categoryId: 'cat-makan' }),
      makeTx({ id: 'tx-2', categoryId: 'cat-belanja' }),
    ])
    repos.categoryRepo = {
      list: vi.fn(async () => [
        makeCategory({ id: 'cat-belanja', name: 'Belanja', icon: '🛒' }),
        makeCategory({ id: 'cat-makan', name: 'Makan', icon: '🍜' }),
      ]),
    } as unknown as CategoryRepo
    renderForm(repos)

    const chipNames = () =>
      within(categoryGroup())
        .getAllByRole('button')
        .map((button) => button.textContent?.replace('✓', '').trim())

    await screen.findByRole('button', { name: /Belanja/ })
    const before = chipNames()
    expect(before).toEqual(['Semua', '🍜 Makan', '🛒 Belanja'])

    await user.click(
      within(categoryGroup()).getByRole('button', { name: /Belanja/ }),
    )

    expect(
      within(categoryGroup()).getByRole('button', { name: /Belanja/ }),
    ).toHaveAttribute('aria-pressed', 'true')
    expect(chipNames()).toEqual(before)
  })
})
