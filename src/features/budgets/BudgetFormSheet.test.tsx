import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { Budget, Category } from '../../shared/db'
import type { BudgetRepo } from './budgetRepo'
import { BudgetFormSheet } from './BudgetFormSheet'

const MAKAN = '10000000-0000-4000-8000-000000000001'
const TRANSPORT = '10000000-0000-4000-8000-000000000002'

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

function makeRepo(overrides: Partial<BudgetRepo> = {}): BudgetRepo {
  return {
    upsert: vi.fn(async (input) => budget(input.categoryId, input.amountIdr)),
    remove: vi.fn(async () => true),
    listByMonth: vi.fn(async () => []),
    copyFromPreviousMonth: vi.fn(async () => 2),
    ...overrides,
  } as unknown as BudgetRepo
}

const CATEGORIES = [category(MAKAN, 'Makan', '🍚'), category(TRANSPORT, 'Transport', '🚌')]

function renderSheet(props: Partial<Parameters<typeof BudgetFormSheet>[0]> = {}) {
  const onClose = vi.fn()
  const onChanged = vi.fn()
  const budgetRepo = makeRepo()
  render(
    <BudgetFormSheet
      open
      onClose={onClose}
      month="2026-12"
      budgetRepo={budgetRepo}
      categories={CATEGORIES}
      budgets={[]}
      initial={null}
      onChanged={onChanged}
      {...props}
    />,
  )
  return { onClose, onChanged, budgetRepo }
}

async function typeAmount(user: ReturnType<typeof userEvent.setup>, text: string) {
  await user.type(screen.getByLabelText('Batas anggaran'), text)
}

describe('BudgetFormSheet', () => {
  it('membuat anggaran total bulanan baru', async () => {
    const user = userEvent.setup()
    const { budgetRepo, onChanged, onClose } = renderSheet()

    // Target default Total bulanan.
    expect(screen.getByRole('button', { name: 'Total bulanan' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    await typeAmount(user, '1000000')
    await user.click(screen.getByRole('button', { name: 'Simpan' }))

    await waitFor(() =>
      expect(budgetRepo.upsert).toHaveBeenCalledWith({
        month: '2026-12',
        categoryId: null,
        amountIdr: 1000000,
      }),
    )
    expect(onChanged).toHaveBeenCalled()
    expect(onClose).toHaveBeenCalled()
  })

  it('memilih kategori sebagai target menyimpan anggaran kategori', async () => {
    const user = userEvent.setup()
    const { budgetRepo } = renderSheet()

    await user.click(screen.getByRole('button', { name: /Makan/ }))
    await typeAmount(user, '500000')
    await user.click(screen.getByRole('button', { name: 'Simpan' }))

    await waitFor(() =>
      expect(budgetRepo.upsert).toHaveBeenCalledWith({
        month: '2026-12',
        categoryId: MAKAN,
        amountIdr: 500000,
      }),
    )
  })

  it('nominal kosong menampilkan error tanpa memanggil repo', async () => {
    const user = userEvent.setup()
    const { budgetRepo } = renderSheet()

    await user.click(screen.getByRole('button', { name: 'Simpan' }))

    expect(
      screen.getByText('Batas anggaran harus lebih dari 0'),
    ).toBeInTheDocument()
    expect(budgetRepo.upsert).not.toHaveBeenCalled()
  })

  it('mode ubah: prefill nominal dan Hapus memanggil remove', async () => {
    const user = userEvent.setup()
    const existing = budget(MAKAN, 250000)
    const { budgetRepo, onChanged } = renderSheet({
      initial: existing,
      budgets: [existing],
    })

    expect(screen.getByLabelText('Batas anggaran')).toHaveValue('250.000')
    await user.click(screen.getByRole('button', { name: 'Hapus' }))

    await waitFor(() =>
      expect(budgetRepo.remove).toHaveBeenCalledWith('2026-12', MAKAN),
    )
    expect(onChanged).toHaveBeenCalled()
  })

  it('mengganti target memuat ulang nominal anggaran yang sudah ada', async () => {
    const user = userEvent.setup()
    const total = budget(null, 1000000)
    const makan = budget(MAKAN, 400000)
    renderSheet({ budgets: [total, makan] })

    await typeAmount(user, '999')
    await user.click(screen.getByRole('button', { name: /Makan/ }))
    expect(screen.getByLabelText('Batas anggaran')).toHaveValue('400.000')

    await user.click(screen.getByRole('button', { name: 'Total bulanan' }))
    expect(screen.getByLabelText('Batas anggaran')).toHaveValue('1.000.000')
  })

  it('Salin dari bulan lalu memanggil copy dan menampilkan hasilnya', async () => {
    const user = userEvent.setup()
    const { budgetRepo, onChanged } = renderSheet()

    await user.click(screen.getByRole('button', { name: 'Salin dari bulan lalu' }))

    await waitFor(() =>
      expect(budgetRepo.copyFromPreviousMonth).toHaveBeenCalledWith('2026-12'),
    )
    expect(
      await screen.findByText('2 anggaran disalin dari bulan lalu'),
    ).toBeInTheDocument()
    expect(onChanged).toHaveBeenCalled()
  })

  it('salin saat tidak ada yang bisa disalin memberi pesan', async () => {
    const user = userEvent.setup()
    renderSheet({ budgetRepo: makeRepo({ copyFromPreviousMonth: vi.fn(async () => 0) }) })

    await user.click(screen.getByRole('button', { name: 'Salin dari bulan lalu' }))

    expect(
      await screen.findByText(
        'Tidak ada anggaran baru untuk disalin dari bulan lalu',
      ),
    ).toBeInTheDocument()
  })

  it('tombol Hapus selalu ada tapi nonaktif saat target belum beranggaran', async () => {
    const user = userEvent.setup()
    const makan = budget(MAKAN, 400000)
    renderSheet({ budgets: [makan] })

    // Total bulanan belum punya anggaran: Hapus ada di DOM namun nonaktif.
    const hapus = document.querySelector<HTMLButtonElement>(
      '.bud-form__actions .ui-btn--danger',
    )
    expect(hapus).not.toBeNull()
    expect(hapus).toBeDisabled()
    expect(hapus).toHaveClass('bud-form__action--placeholder')

    // Pindah ke target yang punya anggaran: tombol yang sama jadi aktif,
    // tanpa menambah/menghapus elemen (tinggi sheet tetap).
    await user.click(screen.getByRole('button', { name: /Makan/ }))
    expect(hapus).toBeEnabled()
    expect(hapus).not.toHaveClass('bud-form__action--placeholder')
    expect(
      document.querySelectorAll('.bud-form__actions .ui-btn--danger'),
    ).toHaveLength(1)
  })

  it('target beranggaran menampilkan info nominal di area yang selalu ada', () => {
    renderSheet({ budgets: [budget(MAKAN, 400000)] })
    const noteArea = document.querySelector('.bud-form__note-area')
    expect(noteArea).not.toBeNull()
    expect(noteArea?.textContent).toBe('')
  })
})
