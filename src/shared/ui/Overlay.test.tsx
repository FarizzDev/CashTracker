import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { BottomSheet } from './BottomSheet'
import { ConfirmDialog } from './ConfirmDialog'

const backState = vi.hoisted(() => ({
  fire: null as (() => void) | null,
  calls: 0,
}))

vi.mock('@capacitor/app', () => ({
  App: {
    addListener: (_event: string, callback: () => void) => {
      backState.calls++
      backState.fire = callback
      return Promise.resolve({
        remove: () => {
          if (backState.fire === callback) backState.fire = null
        },
      })
    },
  },
}))

function fireBack() {
  act(() => {
    backState.fire?.()
  })
}

beforeEach(() => {
  backState.calls = 0
})

afterEach(() => {
  backState.fire = null
})

function SheetHarness({ onClose }: { onClose?: () => void }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button onClick={() => setOpen(true)}>Buka sheet</button>
      <BottomSheet
        open={open}
        onClose={() => {
          setOpen(false)
          onClose?.()
        }}
        title="Filter"
      >
        <input aria-label="Kata kunci" />
        <button onClick={() => setOpen(false)}>Reset</button>
        <button onClick={() => setOpen(false)}>Terapkan</button>
      </BottomSheet>
    </>
  )
}

describe('BottomSheet', () => {
  it('tertutup tidak merender apa pun', () => {
    render(
      <BottomSheet open={false} onClose={() => {}} title="Filter">
        Isi
      </BottomSheet>,
    )
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('terbuka: role dialog, judul, dan fokus pindah ke elemen pertama', async () => {
    const user = userEvent.setup()
    render(<SheetHarness />)
    await user.click(screen.getByRole('button', { name: 'Buka sheet' }))
    const dialog = screen.getByRole('dialog', { name: 'Filter' })
    expect(dialog).toHaveAttribute('aria-modal', 'true')
    expect(screen.getByLabelText('Kata kunci')).toHaveFocus()
  })

  it('label dipakai bila tanpa judul', () => {
    render(
      <BottomSheet open onClose={() => {}} label="Pilih kategori">
        Isi
      </BottomSheet>,
    )
    expect(
      screen.getByRole('dialog', { name: 'Pilih kategori' }),
    ).toBeInTheDocument()
  })

  it('tap latar menutup sheet', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    render(<SheetHarness onClose={onClose} />)
    await user.click(screen.getByRole('button', { name: 'Buka sheet' }))
    fireEvent.click(document.querySelector('.ui-sheet__backdrop')!)
    expect(onClose).toHaveBeenCalledOnce()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('Escape menutup dan fokus kembali ke pemicu', async () => {
    const user = userEvent.setup()
    render(<SheetHarness />)
    const trigger = screen.getByRole('button', { name: 'Buka sheet' })
    await user.click(trigger)
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(trigger).toHaveFocus()
  })

  it('Tab dan Shift+Tab berputar di dalam sheet', async () => {
    const user = userEvent.setup()
    render(<SheetHarness />)
    await user.click(screen.getByRole('button', { name: 'Buka sheet' }))
    const input = screen.getByLabelText('Kata kunci')
    const last = screen.getByRole('button', { name: 'Terapkan' })
    last.focus()
    await user.keyboard('{Tab}')
    expect(input).toHaveFocus()
    await user.keyboard('{Shift>}{Tab}{/Shift}')
    expect(last).toHaveFocus()
  })

  it('geser ke bawah lebih dari 80px menutup sheet', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    render(<SheetHarness onClose={onClose} />)
    await user.click(screen.getByRole('button', { name: 'Buka sheet' }))
    const panel = screen.getByRole('dialog')
    fireEvent.touchStart(panel, { touches: [{ clientY: 100 }] })
    fireEvent.touchEnd(panel, { changedTouches: [{ clientY: 220 }] })
    expect(onClose).toHaveBeenCalledOnce()
  })

  it('geser kecil tidak menutup sheet', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    render(<SheetHarness onClose={onClose} />)
    await user.click(screen.getByRole('button', { name: 'Buka sheet' }))
    const panel = screen.getByRole('dialog')
    fireEvent.touchStart(panel, { touches: [{ clientY: 100 }] })
    fireEvent.touchEnd(panel, { changedTouches: [{ clientY: 140 }] })
    expect(onClose).not.toHaveBeenCalled()
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })

  it('tombol back Android menutup sheet', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    render(<SheetHarness onClose={onClose} />)
    await user.click(screen.getByRole('button', { name: 'Buka sheet' }))
    fireBack()
    expect(onClose).toHaveBeenCalledOnce()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})

function StackHarness() {
  const [sheet, setSheet] = useState(false)
  const [dialog, setDialog] = useState(false)
  return (
    <>
      <button onClick={() => setSheet(true)}>Buka sheet</button>
      <BottomSheet open={sheet} onClose={() => setSheet(false)} title="Filter">
        <button onClick={() => setDialog(true)}>Hapus</button>
      </BottomSheet>
      <ConfirmDialog
        open={dialog}
        title="Yakin?"
        onConfirm={() => setDialog(false)}
        onCancel={() => setDialog(false)}
      />
    </>
  )
}

describe('overlay bertumpuk', () => {
  it('back menutup overlay paling atas lebih dulu dengan satu listener', async () => {
    const user = userEvent.setup()
    render(<StackHarness />)
    await user.click(screen.getByRole('button', { name: 'Buka sheet' }))
    await user.click(screen.getByRole('button', { name: 'Hapus' }))
    expect(
      screen.getByRole('alertdialog', { name: 'Yakin?' }),
    ).toBeInTheDocument()
    expect(backState.calls).toBe(1)

    fireBack()
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(screen.getByRole('dialog', { name: 'Filter' })).toBeInTheDocument()

    fireBack()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})

describe('ConfirmDialog', () => {
  const noop = () => {}

  it('tertutup tidak merender apa pun', () => {
    render(
      <ConfirmDialog
        open={false}
        title="Hapus?"
        onConfirm={noop}
        onCancel={noop}
      />,
    )
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  })

  it('alertdialog dengan judul, deskripsi, dan fokus ke Batal', () => {
    render(
      <ConfirmDialog open title="Hapus transaksi?" onConfirm={noop} onCancel={noop}>
        Tindakan ini tidak bisa dibatalkan.
      </ConfirmDialog>,
    )
    const dialog = screen.getByRole('alertdialog', {
      name: 'Hapus transaksi?',
    })
    expect(dialog).toHaveAttribute('aria-modal', 'true')
    expect(dialog).toHaveAccessibleDescription(
      'Tindakan ini tidak bisa dibatalkan.',
    )
    expect(screen.getByRole('button', { name: 'Batal' })).toHaveFocus()
  })

  it('varian danger memakai tombol danger; default primary', () => {
    const { rerender } = render(
      <ConfirmDialog
        open
        danger
        title="Hapus?"
        confirmLabel="Hapus"
        onConfirm={noop}
        onCancel={noop}
      />,
    )
    expect(screen.getByRole('button', { name: 'Hapus' })).toHaveClass(
      'ui-btn--danger',
    )
    rerender(
      <ConfirmDialog
        open
        title="Simpan?"
        confirmLabel="Simpan"
        onConfirm={noop}
        onCancel={noop}
      />,
    )
    expect(screen.getByRole('button', { name: 'Simpan' })).toHaveClass(
      'ui-btn--primary',
    )
  })

  it('aksi utama dan sekunder memanggil callback', async () => {
    const user = userEvent.setup()
    const onConfirm = vi.fn()
    const onCancel = vi.fn()
    render(
      <ConfirmDialog
        open
        title="Hapus?"
        confirmLabel="Hapus"
        onConfirm={onConfirm}
        onCancel={onCancel}
      />,
    )
    await user.click(screen.getByRole('button', { name: 'Hapus' }))
    expect(onConfirm).toHaveBeenCalledOnce()
    await user.click(screen.getByRole('button', { name: 'Batal' }))
    expect(onCancel).toHaveBeenCalledOnce()
  })

  it('Escape, tap latar, dan back Android memanggil onCancel', async () => {
    const user = userEvent.setup()
    const onCancel = vi.fn()
    const { rerender } = render(
      <ConfirmDialog open title="Hapus?" onConfirm={noop} onCancel={onCancel} />,
    )

    await user.keyboard('{Escape}')
    expect(onCancel).toHaveBeenCalledTimes(1)

    rerender(
      <ConfirmDialog
        open={false}
        title="Hapus?"
        onConfirm={noop}
        onCancel={onCancel}
      />,
    )
    rerender(
      <ConfirmDialog open title="Hapus?" onConfirm={noop} onCancel={onCancel} />,
    )
    fireEvent.click(document.querySelector('.ui-dialog__backdrop')!)
    expect(onCancel).toHaveBeenCalledTimes(2)

    rerender(
      <ConfirmDialog
        open={false}
        title="Hapus?"
        onConfirm={noop}
        onCancel={onCancel}
      />,
    )
    rerender(
      <ConfirmDialog open title="Hapus?" onConfirm={noop} onCancel={onCancel} />,
    )
    fireBack()
    expect(onCancel).toHaveBeenCalledTimes(3)
  })
})
