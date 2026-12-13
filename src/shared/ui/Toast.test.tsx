import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ToastProvider } from './ToastProvider'
import { useToast, type ToastOptions } from './toast-context'

function Trigger({ label, options }: { label: string; options: ToastOptions }) {
  const { showToast } = useToast()
  return <button onClick={() => showToast(options)}>{label}</button>
}

function setup(ui: React.ReactNode) {
  render(<ToastProvider>{ui}</ToastProvider>)
}

// fireEvent sinkron: aman dipakai bersama fake timers vitest.
const click = (name: string) =>
  fireEvent.click(screen.getByRole('button', { name }))

const advance = (ms: number) =>
  act(() => {
    vi.advanceTimersByTime(ms)
  })

describe('Toast', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('muncul di region role=status dengan atribut aria yang benar', () => {
    setup(
      <Trigger label="Simpan" options={{ message: 'Transaksi disimpan' }} />,
    )
    const region = screen.getByRole('status')
    expect(region).toHaveAttribute('aria-live', 'polite')
    expect(region).toHaveAttribute('aria-atomic', 'true')
    expect(region).toBeEmptyDOMElement()

    click('Simpan')
    expect(screen.getByRole('status')).toHaveTextContent('Transaksi disimpan')
  })

  it('tidak menampilkan tombol aksi tanpa actionLabel', () => {
    setup(
      <Trigger label="Simpan" options={{ message: 'Transaksi disimpan' }} />,
    )
    click('Simpan')
    const region = screen.getByRole('status')
    expect(region.querySelector('button')).toBeNull()
  })

  it('memanggil aksi sekali lalu menutup toast', () => {
    const onAction = vi.fn()
    setup(
      <Trigger
        label="Hapus"
        options={{
          message: 'Transaksi dihapus',
          actionLabel: 'BATALKAN',
          onAction,
        }}
      />,
    )
    click('Hapus')
    click('BATALKAN')
    expect(onAction).toHaveBeenCalledOnce()
    expect(screen.getByRole('status')).toBeEmptyDOMElement()
  })

  it('hilang sesudah durasi kustom', () => {
    setup(
      <Trigger label="Simpan" options={{ message: 'Halo', duration: 3000 }} />,
    )
    click('Simpan')
    advance(2999)
    expect(screen.getByRole('status')).toHaveTextContent('Halo')
    advance(1)
    expect(screen.getByRole('status')).toBeEmptyDOMElement()
  })

  it('durasi default 5 detik', () => {
    setup(<Trigger label="Simpan" options={{ message: 'Halo' }} />)
    click('Simpan')
    advance(4999)
    expect(screen.getByRole('status')).toHaveTextContent('Halo')
    advance(1)
    expect(screen.getByRole('status')).toBeEmptyDOMElement()
  })

  it('hanya satu toast aktif: toast baru menggantikan dan mengulang timer', () => {
    setup(
      <>
        <Trigger label="A" options={{ message: 'Pertama', duration: 3000 }} />
        <Trigger label="B" options={{ message: 'Kedua', duration: 3000 }} />
      </>,
    )
    click('A')
    advance(2000)
    click('B')

    const region = screen.getByRole('status')
    expect(region).toHaveTextContent('Kedua')
    expect(region).not.toHaveTextContent('Pertama')
    expect(region.querySelectorAll('.ui-toast')).toHaveLength(1)

    // Timer toast pertama (sisa 1 dtk) tidak boleh menutup toast kedua.
    advance(1500)
    expect(screen.getByRole('status')).toHaveTextContent('Kedua')
    advance(1500)
    expect(screen.getByRole('status')).toBeEmptyDOMElement()
  })

  it('dismissToast menutup toast', () => {
    function Both() {
      const { showToast, dismissToast } = useToast()
      return (
        <>
          <button onClick={() => showToast({ message: 'Halo' })}>Buka</button>
          <button onClick={dismissToast}>Tutup</button>
        </>
      )
    }
    setup(<Both />)
    click('Buka')
    expect(screen.getByRole('status')).toHaveTextContent('Halo')
    click('Tutup')
    expect(screen.getByRole('status')).toBeEmptyDOMElement()
  })

  it('useToast di luar provider melempar error', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(() =>
      render(<Trigger label="x" options={{ message: 'x' }} />),
    ).toThrow(/ToastProvider/)
    spy.mockRestore()
  })
})
