import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { BudgetProgress } from './BudgetProgress'

describe('BudgetProgress', () => {
  it('status aman: badge, class, dan bar teal', () => {
    render(
      <BudgetProgress name="Makan" icon="🍚" spent={40000} limit={100000} />,
    )

    expect(screen.getByText('Aman')).toBeInTheDocument()
    expect(
      screen.getByText('Rp 40.000 dari Rp 100.000 · 40%'),
    ).toBeInTheDocument()
    expect(screen.getByText('Sisa Rp 60.000')).toBeInTheDocument()
    expect(document.querySelector('.bud--aman')).not.toBeNull()
    const bar = screen.getByRole('progressbar')
    expect(bar).toHaveAttribute('aria-valuenow', '40')
    expect(bar).toHaveAttribute('aria-label', 'Makan, 40% terpakai')
  })

  it('status hampir habis di 80%', () => {
    render(<BudgetProgress name="Transport" spent={80000} limit={100000} />)

    expect(screen.getByText('Hampir habis')).toBeInTheDocument()
    expect(document.querySelector('.bud--hampir')).not.toBeNull()
    expect(screen.getByRole('progressbar')).toHaveAttribute(
      'aria-valuenow',
      '80',
    )
  })

  it('status terlewati: teks Lebih dan bar rose', () => {
    render(<BudgetProgress name="Hiburan" spent={150000} limit={100000} />)

    expect(screen.getByText('Terlewati')).toBeInTheDocument()
    expect(screen.getByText('Lebih Rp 50.000')).toBeInTheDocument()
    expect(document.querySelector('.bud--terlewati')).not.toBeNull()
    // Persen teks bisa > 100, aria-valuenow dijepit ke 100.
    expect(screen.getByRole('progressbar')).toHaveAttribute(
      'aria-valuenow',
      '100',
    )
    expect(
      screen.getByText('Rp 150.000 dari Rp 100.000 · 150%'),
    ).toBeInTheDocument()
  })

  it('tanpa ikon: nama tampil polos', () => {
    render(<BudgetProgress name="Lainnya" spent={0} limit={50000} />)

    expect(screen.getByText('Lainnya')).toBeInTheDocument()
    expect(document.querySelector('.bud__icon')).toBeNull()
  })
})
