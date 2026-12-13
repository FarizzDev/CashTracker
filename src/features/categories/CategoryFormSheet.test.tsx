import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { Category } from '../../shared/db'
import type { CategoryRepo } from './categoryRepo'
import { CategoryFormSheet } from './CategoryFormSheet'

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
      makeCategory({
        id: 'new',
        name: input.name,
        type: input.type,
        icon: input.icon,
      }),
    ),
    update: vi.fn(async (id, patch) => makeCategory({ id, ...patch })),
    archive: vi.fn(async (id) => makeCategory({ id, archived: true })),
    unarchive: vi.fn(async (id) => makeCategory({ id, archived: false })),
    ...overrides,
  }
}

function renderSheet(
  props: Partial<Parameters<typeof CategoryFormSheet>[0]> = {},
) {
  const onClose = vi.fn()
  const onSaved = vi.fn()
  const categoryRepo = makeRepo()
  render(
    <CategoryFormSheet
      open
      onClose={onClose}
      categoryRepo={categoryRepo}
      initial={null}
      defaultType="keluar"
      onSaved={onSaved}
      {...props}
    />,
  )
  return { onClose, onSaved, categoryRepo }
}

describe('CategoryFormSheet', () => {
  it('mode tambah: nama kosong menampilkan field error tanpa memanggil repo', async () => {
    const user = userEvent.setup()
    const { categoryRepo, onSaved } = renderSheet()

    await user.click(screen.getByRole('button', { name: 'Simpan' }))

    expect(
      screen.getByText('Nama kategori tidak boleh kosong'),
    ).toBeInTheDocument()
    expect(categoryRepo.create).not.toHaveBeenCalled()
    expect(onSaved).not.toHaveBeenCalled()
  })

  it('nama duplikat dari repo tampil sebagai field error', async () => {
    const user = userEvent.setup()
    const categoryRepo = makeRepo({
      create: vi.fn(async () => {
        throw new Error('Nama kategori sudah dipakai untuk tipe keluar: Makan')
      }),
    })
    const onSaved = vi.fn()
    render(
      <CategoryFormSheet
        open
        onClose={vi.fn()}
        categoryRepo={categoryRepo}
        initial={null}
        defaultType="keluar"
        onSaved={onSaved}
      />,
    )

    await user.type(screen.getByLabelText('Nama kategori'), 'Makan')
    await user.click(screen.getByRole('button', { name: 'Simpan' }))

    expect(
      await screen.findByText('Nama kategori sudah dipakai untuk tipe ini'),
    ).toBeInTheDocument()
    expect(onSaved).not.toHaveBeenCalled()
  })

  it('error repo lain tampil sebagai Alert di sheet', async () => {
    const user = userEvent.setup()
    const categoryRepo = makeRepo({
      create: vi.fn(async () => {
        throw new Error('Database sedang sibuk')
      }),
    })
    render(
      <CategoryFormSheet
        open
        onClose={vi.fn()}
        categoryRepo={categoryRepo}
        initial={null}
        defaultType="keluar"
        onSaved={vi.fn()}
      />,
    )

    await user.type(screen.getByLabelText('Nama kategori'), 'Kopi')
    await user.click(screen.getByRole('button', { name: 'Simpan' }))

    expect(await screen.findByText('Database sedang sibuk')).toBeInTheDocument()
  })

  it('tambah sukses: create dengan nama ter-trim, ikon, tipe; lalu onSaved + onClose', async () => {
    const user = userEvent.setup()
    const { categoryRepo, onSaved, onClose } = renderSheet()

    await user.type(screen.getByLabelText('Nama kategori'), '  Kopi  ')
    await user.click(screen.getByRole('radio', { name: 'Masuk' }))
    await user.click(screen.getByRole('button', { name: 'Ikon 🚌' }))
    await user.click(screen.getByRole('button', { name: 'Simpan' }))

    await waitFor(() => expect(onSaved).toHaveBeenCalledTimes(1))
    expect(categoryRepo.create).toHaveBeenCalledWith({
      type: 'masuk',
      name: 'Kopi',
      icon: '🚌',
    })
    expect(onSaved.mock.calls[0]![0]).toMatchObject({
      name: 'Kopi',
      type: 'masuk',
      icon: '🚌',
    })
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('mode ubah: tanpa Segmented tipe, simpan memanggil update', async () => {
    const user = userEvent.setup()
    const initial = makeCategory({ name: 'Gaji', type: 'masuk', icon: '💼' })
    const { categoryRepo, onSaved } = renderSheet({ initial })

    expect(
      screen.queryByRole('radiogroup', { name: 'Tipe kategori' }),
    ).toBeNull()
    expect(screen.getByLabelText('Nama kategori')).toHaveValue('Gaji')

    await user.clear(screen.getByLabelText('Nama kategori'))
    await user.type(screen.getByLabelText('Nama kategori'), 'Gaji Pokok')
    await user.click(screen.getByRole('button', { name: 'Simpan' }))

    await waitFor(() => expect(onSaved).toHaveBeenCalled())
    expect(categoryRepo.update).toHaveBeenCalledWith('cat-1', {
      name: 'Gaji Pokok',
      icon: '💼',
    })
    expect(categoryRepo.create).not.toHaveBeenCalled()
  })

  it('mode ubah: Arsipkan memanggil archive lalu onSaved + onClose', async () => {
    const user = userEvent.setup()
    const initial = makeCategory()
    const { categoryRepo, onSaved, onClose } = renderSheet({ initial })

    await user.click(screen.getByRole('button', { name: 'Arsipkan' }))

    await waitFor(() => expect(onSaved).toHaveBeenCalled())
    expect(categoryRepo.archive).toHaveBeenCalledWith('cat-1')
    expect(onSaved.mock.calls[0]![0]).toMatchObject({ archived: true })
    expect(onClose).toHaveBeenCalled()
  })

  it('mode ubah arsip: tombol Aktifkan lagi memanggil unarchive', async () => {
    const user = userEvent.setup()
    const initial = makeCategory({ archived: true })
    const { categoryRepo } = renderSheet({ initial })

    await user.click(screen.getByRole('button', { name: 'Aktifkan lagi' }))

    await waitFor(() =>
      expect(categoryRepo.unarchive).toHaveBeenCalledWith('cat-1'),
    )
    expect(categoryRepo.archive).not.toHaveBeenCalled()
  })
})
