import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { Field } from './Field'

describe('Field', () => {
  it('menghubungkan label dengan input', async () => {
    const user = userEvent.setup()
    render(<Field label="Catatan" />)
    await user.click(screen.getByText('Catatan'))
    expect(screen.getByLabelText('Catatan')).toHaveFocus()
  })

  it('menampilkan hint dan menghubungkannya lewat aria-describedby', () => {
    render(<Field label="Nama" hint="Unik untuk tiap tipe." />)
    const input = screen.getByLabelText('Nama')
    const hint = screen.getByText('Unik untuk tiap tipe.')
    expect(input).not.toHaveAttribute('aria-invalid')
    expect(input.getAttribute('aria-describedby')).toBe(hint.closest('p')?.id)
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('state error: tidak valid, pesan terbaca, menggantikan hint', () => {
    render(
      <Field label="Kategori" hint="Ini hint" error="Pilih kategori dulu." />,
    )
    const input = screen.getByLabelText('Kategori')
    expect(input).toHaveAttribute('aria-invalid', 'true')
    const alert = screen.getByRole('alert')
    expect(alert).toHaveTextContent('Pilih kategori dulu.')
    expect(input.getAttribute('aria-describedby')).toBe(alert.id)
    expect(screen.queryByText('Ini hint')).not.toBeInTheDocument()
    expect(input.closest('.ui-field')).toHaveClass('ui-field--error')
  })

  it('error hilang saat tidak ada pesan', () => {
    const { rerender } = render(<Field label="Nama" error="Wajib diisi" />)
    expect(screen.getByRole('alert')).toBeInTheDocument()
    rerender(<Field label="Nama" />)
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.getByLabelText('Nama')).not.toHaveAttribute('aria-invalid')
  })

  it('mendukung disabled', () => {
    render(<Field label="Nama" disabled />)
    expect(screen.getByLabelText('Nama')).toBeDisabled()
  })
})
