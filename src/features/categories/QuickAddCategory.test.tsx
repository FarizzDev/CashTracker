import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { Category } from '../../shared/db'
import type { CategoryRepo } from './categoryRepo'
import { QuickAddCategory } from './QuickAddCategory'

function makeCategory(overrides: Partial<Category> = {}): Category {
  return {
    id: 'cat-1',
    name: 'Kopi',
    type: 'keluar',
    icon: '🍚',
    isDefault: false,
    archived: false,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  }
}

function makeRepo(overrides: Partial<CategoryRepo> = {}): CategoryRepo {
  return {
    list: vi.fn(async () => []),
    getById: vi.fn(async () => null),
    create: vi.fn(async (input) =>
      makeCategory({ id: 'new', name: input.name, type: input.type, icon: input.icon }),
    ),
    update: vi.fn(async (id, patch) => makeCategory({ id, ...patch })),
    archive: vi.fn(async (id) => makeCategory({ id, archived: true })),
    unarchive: vi.fn(async (id) => makeCategory({ id, archived: false })),
    ...overrides,
  }
}

describe('QuickAddCategory', () => {
  it('chip + Baru membuka sheet lalu kategori baru langsung diteruskan', async () => {
    const user = userEvent.setup()
    const categoryRepo = makeRepo()
    const onCreated = vi.fn()

    render(
      <QuickAddCategory
        categoryRepo={categoryRepo}
        type="keluar"
        onCreated={onCreated}
      />,
    )

    await user.click(screen.getByRole('button', { name: '+ Baru' }))
    const dialog = screen.getByRole('dialog', { name: 'Kategori baru' })
    expect(dialog).toBeInTheDocument()

    await user.type(screen.getByLabelText('Nama kategori'), 'Kopi')
    await user.click(screen.getByRole('button', { name: 'Ikon 🚌' }))
    await user.click(screen.getByRole('button', { name: 'Simpan' }))

    await waitFor(() => expect(onCreated).toHaveBeenCalledTimes(1))
    // Tipe mengikuti pemanggil, bukan input pengguna.
    expect(categoryRepo.create).toHaveBeenCalledWith({
      type: 'keluar',
      name: 'Kopi',
      icon: '🚌',
    })
    expect(onCreated.mock.calls[0]![0]).toMatchObject({
      id: 'new',
      name: 'Kopi',
      type: 'keluar',
    })
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('tipe masuk diteruskan apa adanya', async () => {
    const user = userEvent.setup()
    const categoryRepo = makeRepo()
    render(
      <QuickAddCategory
        categoryRepo={categoryRepo}
        type="masuk"
        onCreated={vi.fn()}
      />,
    )

    await user.click(screen.getByRole('button', { name: '+ Baru' }))
    await user.type(screen.getByLabelText('Nama kategori'), 'Bonus')
    await user.click(screen.getByRole('button', { name: 'Simpan' }))

    await waitFor(() =>
      expect(categoryRepo.create).toHaveBeenCalledWith(
        expect.objectContaining({ type: 'masuk', name: 'Bonus' }),
      ),
    )
  })

  it('nama kosong menampilkan field error tanpa memanggil repo', async () => {
    const user = userEvent.setup()
    const categoryRepo = makeRepo()
    render(
      <QuickAddCategory
        categoryRepo={categoryRepo}
        type="keluar"
        onCreated={vi.fn()}
      />,
    )

    await user.click(screen.getByRole('button', { name: '+ Baru' }))
    await user.click(screen.getByRole('button', { name: 'Simpan' }))

    expect(
      screen.getByText('Nama kategori tidak boleh kosong'),
    ).toBeInTheDocument()
    expect(categoryRepo.create).not.toHaveBeenCalled()
  })

  it('nama duplikat dari repo tampil sebagai field error', async () => {
    const user = userEvent.setup()
    const categoryRepo = makeRepo({
      create: vi.fn(async () => {
        throw new Error('Nama kategori sudah dipakai untuk tipe keluar: Kopi')
      }),
    })
    const onCreated = vi.fn()
    render(
      <QuickAddCategory
        categoryRepo={categoryRepo}
        type="keluar"
        onCreated={onCreated}
      />,
    )

    await user.click(screen.getByRole('button', { name: '+ Baru' }))
    await user.type(screen.getByLabelText('Nama kategori'), 'Kopi')
    await user.click(screen.getByRole('button', { name: 'Simpan' }))

    expect(
      await screen.findByText('Nama kategori sudah dipakai untuk tipe ini'),
    ).toBeInTheDocument()
    expect(onCreated).not.toHaveBeenCalled()
  })

  it('Batal menutup sheet tanpa membuat kategori', async () => {
    const user = userEvent.setup()
    const categoryRepo = makeRepo()
    render(
      <QuickAddCategory
        categoryRepo={categoryRepo}
        type="keluar"
        onCreated={vi.fn()}
      />,
    )

    await user.click(screen.getByRole('button', { name: '+ Baru' }))
    await user.click(screen.getByRole('button', { name: 'Batal' }))

    expect(screen.queryByRole('dialog')).toBeNull()
    expect(categoryRepo.create).not.toHaveBeenCalled()
  })
})
