import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { Category, Transaction } from '../../shared/db'
import { TransactionItem } from './TransactionItem'

const tx: Transaction = {
  id: 'tx1',
  type: 'masuk',
  amountIdr: 35000,
  categoryId: 'cat1',
  date: '2026-12-13',
  note: 'Gaji mingguan',
  createdAt: '2026-12-13T00:00:00.000Z',
  updatedAt: '2026-12-13T00:00:00.000Z',
}

const category: Category = {
  id: 'cat1',
  name: 'Gaji',
  type: 'masuk',
  icon: '💼',
  isDefault: true,
  archived: false,
  createdAt: '2026-12-13T00:00:00.000Z',
  updatedAt: '2026-12-13T00:00:00.000Z',
}

describe('TransactionItem', () => {
  it('menampilkan masuk dengan tanda + dan warna masuk', () => {
    render(<TransactionItem transaction={tx} category={category} />)
    expect(screen.getByText('+Rp 35.000')).toHaveClass('tx-item__amount--in')
    expect(screen.getByText('Gaji')).toBeInTheDocument()
    expect(screen.getByText(/Gaji mingguan/)).toBeInTheDocument()
    expect(screen.getByText('13 Des 2026')).toBeInTheDocument()
  })

  it('menampilkan keluar dengan tanda - dan warna keluar', () => {
    render(
      <TransactionItem
        transaction={{ ...tx, type: 'keluar', amountIdr: 20000 }}
        category={category}
      />,
    )
    expect(screen.getByText('-Rp 20.000')).toHaveClass('tx-item__amount--out')
  })

  it('fallback tanpa kategori: ikon netral dan label Tanpa kategori', () => {
    render(<TransactionItem transaction={{ ...tx, categoryId: null }} />)
    expect(screen.getByText('Tanpa kategori')).toBeInTheDocument()
    expect(screen.getByText('💸')).toBeInTheDocument()
  })

  it('dengan onSelect menjadi tombol dan memanggil onSelect', async () => {
    const user = userEvent.setup()
    const onSelect = vi.fn()
    render(
      <TransactionItem
        transaction={tx}
        category={category}
        onSelect={onSelect}
      />,
    )

    const button = screen.getByRole('button')
    await user.click(button)
    expect(onSelect).toHaveBeenCalledWith(tx)
  })

  it('tanpa onSelect tidak merender tombol', () => {
    render(<TransactionItem transaction={tx} category={category} />)
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })
})
