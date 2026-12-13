import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import type { Category } from '../../shared/db'
import type { CategoryRepo } from './categoryRepo'
import { CategoriesPage } from './CategoriesPage'

function makeCategory(overrides: Partial<Category> = {}): Category {
  return {
    id: 'cat-1',
    name: 'Makan',
    type: 'keluar',
    icon: '🍚',
    isDefault: true,
    archived: false,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  }
}

/** Repo in-memory sederhana yang cukup untuk perilaku halaman. */
function makeRepo(seed: Category[]): CategoryRepo {
  let items = [...seed]
  let seq = 0
  const now = () => new Date(2026, 0, 1, 0, 0, ++seq).toISOString()

  return {
    list: async (options = {}) =>
      items
        .filter((c) => options.type === undefined || c.type === options.type)
        .filter((c) => options.includeArchived || !c.archived),
    getById: async (id) => items.find((c) => c.id === id) ?? null,
    create: async (input) => {
      const created = makeCategory({
        id: `new-${++seq}`,
        name: input.name,
        type: input.type,
        icon: input.icon ?? null,
        isDefault: false,
        createdAt: now(),
        updatedAt: now(),
      })
      items = [...items, created]
      return created
    },
    update: async (id, patch) => {
      items = items.map((c) => (c.id === id ? { ...c, ...patch } : c))
      return items.find((c) => c.id === id)!
    },
    archive: async (id) => {
      items = items.map((c) => (c.id === id ? { ...c, archived: true } : c))
      return items.find((c) => c.id === id)!
    },
    unarchive: async (id) => {
      items = items.map((c) => (c.id === id ? { ...c, archived: false } : c))
      return items.find((c) => c.id === id)!
    },
  }
}

function renderPage(repo: CategoryRepo) {
  return render(
    <MemoryRouter initialEntries={['/pengaturan/kategori']}>
      <CategoriesPage deps={{ categoryRepo: repo }} />
    </MemoryRouter>,
  )
}

const SEED = [
  makeCategory({ id: 'k1', name: 'Makan', type: 'keluar', isDefault: true }),
  makeCategory({ id: 'k2', name: 'Belanja', type: 'keluar', isDefault: true }),
  makeCategory({
    id: 'k3',
    name: 'Lama',
    type: 'keluar',
    isDefault: false,
    archived: true,
  }),
  makeCategory({ id: 'm1', name: 'Gaji', type: 'masuk', isDefault: true }),
]

describe('CategoriesPage', () => {
  it('heading langsung tampil dan segmen menyaring per tipe', async () => {
    const user = userEvent.setup()
    renderPage(makeRepo(SEED))

    expect(
      screen.getByRole('heading', { name: 'Kelola kategori' }),
    ).toBeInTheDocument()

    expect(await screen.findByText('Makan')).toBeInTheDocument()
    expect(screen.getByText('Belanja')).toBeInTheDocument()
    expect(screen.queryByText('Gaji')).toBeNull()

    await user.click(screen.getByRole('radio', { name: 'Masuk' }))
    expect(await screen.findByText('Gaji')).toBeInTheDocument()
    expect(screen.queryByText('Makan')).toBeNull()
  })

  it('kategori arsip tersembunyi sampai chip arsip aktif', async () => {
    const user = userEvent.setup()
    renderPage(makeRepo(SEED))

    expect(await screen.findByText('Makan')).toBeInTheDocument()
    expect(screen.queryByText('Lama')).toBeNull()

    await user.click(screen.getByRole('button', { name: 'Tampilkan arsip' }))
    expect(screen.getByText('Lama')).toBeInTheDocument()
    expect(screen.getByText('Diarsipkan')).toBeInTheDocument()
  })

  it('tambah kategori lewat sheet langsung tampil di daftar', async () => {
    const user = userEvent.setup()
    renderPage(makeRepo(SEED))

    expect(await screen.findByText('Makan')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: '+ Tambah kategori' }))

    const dialog = screen.getByRole('dialog', { name: 'Tambah kategori' })
    expect(dialog).toBeInTheDocument()
    await user.type(screen.getByLabelText('Nama kategori'), 'Kopi')
    await user.click(screen.getByRole('button', { name: 'Simpan' }))

    await waitFor(() => expect(screen.getByText('Kopi')).toBeInTheDocument())
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('kategori baru bertipe lain memindahkan segmen aktif', async () => {
    const user = userEvent.setup()
    renderPage(makeRepo(SEED))

    expect(await screen.findByText('Makan')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: '+ Tambah kategori' }))
    await user.type(screen.getByLabelText('Nama kategori'), 'Bonus')
    const dialog = screen.getByRole('dialog', { name: 'Tambah kategori' })
    await user.click(within(dialog).getByRole('radio', { name: 'Masuk' }))
    await user.click(screen.getByRole('button', { name: 'Simpan' }))

    await waitFor(() =>
      expect(screen.getByRole('radio', { name: /Masuk/ })).toHaveAttribute(
        'aria-checked',
        'true',
      ),
    )
    expect(screen.getByText('Bonus')).toBeInTheDocument()
  })

  it('ketuk item membuka sheet ubah dan arsip menghilangkan dari daftar', async () => {
    const user = userEvent.setup()
    renderPage(makeRepo(SEED))

    await user.click(await screen.findByRole('button', { name: /Belanja/ }))
    expect(
      screen.getByRole('dialog', { name: 'Ubah kategori' }),
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Arsipkan' }))
    await waitFor(() => expect(screen.queryByText('Belanja')).toBeNull())
    expect(screen.getByText('Makan')).toBeInTheDocument()
  })

  it('empty state tampil saat tipe tidak punya kategori', async () => {
    const user = userEvent.setup()
    renderPage(makeRepo([SEED[0]!]))

    expect(await screen.findByText('Makan')).toBeInTheDocument()
    await user.click(screen.getByRole('radio', { name: 'Masuk' }))
    expect(screen.getByText('Belum ada kategori')).toBeInTheDocument()
  })
})
