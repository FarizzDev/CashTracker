import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { Preferences } from '@capacitor/preferences'
import { App, AppRoutes } from './App'

vi.mock('@capacitor/preferences', () => ({
  Preferences: {
    get: vi.fn(),
    set: vi.fn(),
    remove: vi.fn(),
  },
}))

const getMock = vi.mocked(Preferences.get)
const setMock = vi.mocked(Preferences.set)

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AppRoutes />
    </MemoryRouter>,
  )
}

function renderHistory(entries: string[]) {
  return render(
    <MemoryRouter initialEntries={entries} initialIndex={entries.length - 1}>
      <AppRoutes />
    </MemoryRouter>,
  )
}

beforeEach(() => {
  vi.clearAllMocks()
  getMock.mockResolvedValue({ value: 'true' })
  setMock.mockResolvedValue()
})

describe('App shell (T10)', () => {
  it('menampilkan Beranda dengan 4 tab di BottomNav', () => {
    renderAt('/')
    expect(
      screen.getByRole('heading', { name: 'Cash Tracker' }),
    ).toBeInTheDocument()
    const nav = screen.getByRole('navigation', { name: 'Navigasi utama' })
    for (const label of ['Beranda', 'Transaksi', 'Anggaran', 'Grafik']) {
      expect(screen.getByRole('link', { name: label })).toBeInTheDocument()
    }
    expect(nav).toContainElement(screen.getByRole('link', { name: 'Beranda' }))
    expect(screen.getByRole('link', { name: 'Beranda' })).toHaveAttribute(
      'aria-current',
      'page',
    )
  })

  it('berpindah antar tab lewat BottomNav', async () => {
    const user = userEvent.setup()
    renderAt('/')

    await user.click(screen.getByRole('link', { name: 'Transaksi' }))
    expect(
      screen.getByRole('heading', { name: 'Transaksi' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Transaksi' })).toHaveAttribute(
      'aria-current',
      'page',
    )

    await user.click(screen.getByRole('link', { name: 'Anggaran' }))
    expect(
      screen.getByRole('heading', { name: 'Anggaran' }),
    ).toBeInTheDocument()

    await user.click(screen.getByRole('link', { name: 'Grafik' }))
    expect(screen.getByRole('heading', { name: 'Grafik' })).toBeInTheDocument()

    await user.click(screen.getByRole('link', { name: 'Beranda' }))
    expect(
      screen.getByRole('heading', { name: 'Cash Tracker' }),
    ).toBeInTheDocument()
  })

  it('form layout tidak menampilkan BottomNav', () => {
    renderAt('/transaksi/baru')
    expect(
      screen.getByRole('heading', { name: 'Tambah Transaksi' }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('navigation', { name: 'Navigasi utama' }),
    ).not.toBeInTheDocument()
  })

  it('tombol kembali di form kembali ke halaman sebelumnya', async () => {
    const user = userEvent.setup()
    renderHistory(['/transaksi', '/transaksi/baru'])

    await user.click(screen.getByRole('button', { name: 'Kembali' }))
    expect(
      screen.getByRole('heading', { name: 'Transaksi' }),
    ).toBeInTheDocument()
  })

  it('rute tidak dikenal dialihkan ke Beranda', () => {
    renderAt('/tidak-ada')
    expect(
      screen.getByRole('heading', { name: 'Cash Tracker' }),
    ).toBeInTheDocument()
  })
})

describe('Pengaturan (T11)', () => {
  it('terbuka dari ikon gear Beranda dan back kembali', async () => {
    const user = userEvent.setup()
    renderAt('/')

    await user.click(screen.getByRole('button', { name: 'Pengaturan' }))
    expect(
      screen.getByRole('heading', { name: 'Pengaturan' }),
    ).toBeInTheDocument()
    for (const label of [
      'Kelola kategori',
      'Tentang aplikasi',
      'Peringatan data lokal',
    ]) {
      expect(screen.getByRole('button', { name: label })).toBeInTheDocument()
    }
    expect(
      screen.queryByRole('navigation', { name: 'Navigasi utama' }),
    ).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Kembali' }))
    expect(
      screen.getByRole('heading', { name: 'Cash Tracker' }),
    ).toBeInTheDocument()
  })

  it('membuka sub-halaman kategori lalu kembali', async () => {
    const user = userEvent.setup()
    renderHistory(['/', '/pengaturan'])

    await user.click(screen.getByRole('button', { name: 'Kelola kategori' }))
    expect(
      screen.getByRole('heading', { name: 'Kelola kategori' }),
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Kembali' }))
    await waitFor(() =>
      expect(
        screen.getByRole('heading', { name: 'Pengaturan' }),
      ).toBeInTheDocument(),
    )
  })
})

describe('Onboarding (T11)', () => {
  it('tampil sekali lalu tersimpan setelah Mulai', async () => {
    const user = userEvent.setup()
    getMock.mockResolvedValue({ value: null })
    render(<App />)

    const alert = await screen.findByText('Data hanya tersimpan di HP ini')
    expect(alert).toBeInTheDocument()
    expect(
      screen.queryByRole('navigation', { name: 'Navigasi utama' }),
    ).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Mulai' }))

    expect(setMock).toHaveBeenCalledWith({
      key: 'onboarding.done',
      value: 'true',
    })
    expect(
      screen.getByRole('heading', { name: 'Cash Tracker' }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Mulai' }),
    ).not.toBeInTheDocument()
  })

  it('tidak tampil bila flag sudah tersimpan', async () => {
    getMock.mockResolvedValue({ value: 'true' })
    render(<App />)

    await waitFor(() =>
      expect(
        screen.getByRole('heading', { name: 'Cash Tracker' }),
      ).toBeInTheDocument(),
    )
    expect(
      screen.queryByRole('button', { name: 'Mulai' }),
    ).not.toBeInTheDocument()
  })
})
