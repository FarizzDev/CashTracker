import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { AppBar } from './AppBar'
import { EmptyState } from './EmptyState'

describe('AppBar', () => {
  it('judul saja tanpa tombol kembali', () => {
    render(<AppBar title="Beranda" />)
    expect(screen.getByRole('heading', { name: 'Beranda' })).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Kembali' }),
    ).not.toBeInTheDocument()
  })

  it('tombol kembali punya label aksesibilitas dan memanggil onBack', async () => {
    const user = userEvent.setup()
    const onBack = vi.fn()
    render(<AppBar title="Detail" onBack={onBack} />)
    await user.click(screen.getByRole('button', { name: 'Kembali' }))
    expect(onBack).toHaveBeenCalledOnce()
  })

  it('aksi kanan dirender', () => {
    render(<AppBar title="Pengaturan" action={<button>Simpan</button>} />)
    expect(screen.getByRole('button', { name: 'Simpan' })).toBeInTheDocument()
  })
})

describe('EmptyState', () => {
  it('menampilkan ikon dekoratif, judul, teks, dan aksi', () => {
    render(
      <EmptyState
        icon="📭"
        title="Belum ada transaksi"
        action={<button>Tambah</button>}
      >
        Catat transaksi pertama.
      </EmptyState>,
    )
    expect(
      screen.getByRole('heading', { name: 'Belum ada transaksi' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Catat transaksi pertama.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Tambah' })).toBeInTheDocument()
    expect(document.querySelector('.ui-empty__icon')).toHaveAttribute(
      'aria-hidden',
      'true',
    )
  })

  it('tanpa ikon dan aksi tetap valid', () => {
    render(<EmptyState title="Kosong" />)
    expect(document.querySelector('.ui-empty__icon')).toBeNull()
    expect(document.querySelector('.ui-empty__action')).toBeNull()
  })
})
