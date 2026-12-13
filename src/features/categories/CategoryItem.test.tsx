import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { Category } from '../../shared/db'
import { CategoryItem } from './CategoryItem'

function makeCategory(overrides: Partial<Category> = {}): Category {
  return {
    id: 'cat-1',
    name: 'Makan',
    type: 'keluar',
    icon: '🍚',
    isDefault: false,
    archived: false,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  }
}

describe('CategoryItem', () => {
  it('ikon, nama, dan badge Bawaan untuk kategori bawaan', () => {
    render(<CategoryItem category={makeCategory({ isDefault: true })} />)
    expect(screen.getByText('Makan')).toBeInTheDocument()
    expect(screen.getByText('Bawaan')).toBeInTheDocument()
    expect(screen.getByText('🍚')).toBeInTheDocument()
  })

  it('badge Diarsipkan menang atas Bawaan', () => {
    render(
      <CategoryItem
        category={makeCategory({ archived: true, isDefault: true })}
      />,
    )
    expect(screen.getByText('Diarsipkan')).toBeInTheDocument()
    expect(screen.queryByText('Bawaan')).toBeNull()
  })

  it('kategori kustom aktif tanpa badge', () => {
    render(<CategoryItem category={makeCategory()} />)
    expect(screen.getByText('Makan')).toBeInTheDocument()
    expect(screen.queryByText('Bawaan')).toBeNull()
    expect(screen.queryByText('Diarsipkan')).toBeNull()
  })

  it('ikon null memakai fallback netral', () => {
    render(<CategoryItem category={makeCategory({ icon: null })} />)
    expect(screen.getByText('📂')).toBeInTheDocument()
  })

  it('dengan onSelect dirender sebagai tombol yang memanggil onSelect', async () => {
    const user = userEvent.setup()
    const category = makeCategory()
    const onSelect = vi.fn()
    render(<CategoryItem category={category} onSelect={onSelect} />)

    const button = screen.getByRole('button', { name: /Makan/ })
    expect(button).toHaveAttribute('type', 'button')
    await user.click(button)
    expect(onSelect).toHaveBeenCalledWith(category)
  })

  it('tanpa onSelect bukan tombol', () => {
    render(<CategoryItem category={makeCategory()} />)
    expect(screen.queryByRole('button')).toBeNull()
  })
})
