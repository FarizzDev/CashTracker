import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import ComponentsPage from './ComponentsPage'

describe('ComponentsPage', () => {
  it('menampilkan semua varian komponen', () => {
    render(<ComponentsPage />)
    for (const name of [
      'Button',
      'Fab',
      'Field',
      'AmountField',
      'Segmented',
      'Chip',
      'Card',
      'Badge',
      'Alert',
      'Toast',
    ]) {
      expect(screen.getByRole('heading', { name })).toBeInTheDocument()
    }
    expect(
      document.querySelectorAll('.ui-btn--primary').length,
    ).toBeGreaterThan(1)
    expect(document.querySelector('.ui-btn--secondary')).not.toBeNull()
    expect(document.querySelector('.ui-btn--danger')).not.toBeNull()
    expect(document.querySelector('.ui-btn--text')).not.toBeNull()
    expect(document.querySelector('.ui-btn:disabled')).not.toBeNull()
    expect(document.querySelector('.ui-btn--block')).not.toBeNull()
    expect(document.querySelector('.ui-fab')).not.toBeNull()
    expect(document.querySelector('.ui-field--error')).not.toBeNull()
    expect(document.querySelector('.ui-field--amount')).not.toBeNull()
    expect(screen.getAllByRole('radio')).toHaveLength(2)
    expect(
      document.querySelector('.ui-chip[aria-pressed="true"]'),
    ).not.toBeNull()
    expect(
      document.querySelector('.ui-chip[aria-pressed="false"]'),
    ).not.toBeNull()
    expect(document.querySelector('.ui-card')).not.toBeNull()
    for (const status of ['ok', 'warn', 'over']) {
      expect(document.querySelector(`.ui-badge--${status}`)).not.toBeNull()
    }
    expect(document.querySelector('.ui-alert--info')).not.toBeNull()
    expect(document.querySelector('.ui-alert--bad')).not.toBeNull()
  })

  it('Toast demo muncul dan aksi BATALKAN dipanggil', async () => {
    const user = userEvent.setup()
    render(<ComponentsPage />)
    await user.click(screen.getByRole('button', { name: 'Toast dengan aksi' }))
    expect(screen.getByRole('status')).toHaveTextContent('Transaksi dihapus')
    await user.click(screen.getByRole('button', { name: 'BATALKAN' }))
    expect(screen.getByRole('status')).toBeEmptyDOMElement()
    expect(screen.getByText(/Aksi BATALKAN dipanggil/)).toBeInTheDocument()
  })

  it('Segmented demo berpindah pilihan', async () => {
    const user = userEvent.setup()
    render(<ComponentsPage />)
    await user.click(screen.getByRole('radio', { name: 'Pemasukan' }))
    expect(screen.getByTestId('seg-value')).toHaveTextContent('in')
  })

  it('AmountField interaktif menampilkan nilai integer', async () => {
    const user = userEvent.setup()
    render(<ComponentsPage />)
    expect(screen.getByTestId('amount-value')).toHaveTextContent('1250000')
    const input = screen.getByLabelText('Nominal (Rp)')
    await user.clear(input)
    await user.type(input, '72500')
    expect(input).toHaveValue('72.500')
    expect(screen.getByTestId('amount-value')).toHaveTextContent('72500')
  })
})
