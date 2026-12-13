import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { CATEGORY_ICONS, IconPicker } from './IconPicker'

describe('IconPicker', () => {
  it('renders around 24 icons as buttons', () => {
    render(<IconPicker value={null} onChange={() => {}} />)
    const options = screen.getAllByRole('button')
    expect(options).toHaveLength(CATEGORY_ICONS.length)
    expect(CATEGORY_ICONS.length).toBeGreaterThanOrEqual(20)
    expect(CATEGORY_ICONS.length).toBeLessThanOrEqual(30)
  })

  it('klik memanggil onChange dengan ikon', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<IconPicker value={null} onChange={onChange} />)
    await user.click(screen.getByRole('button', { name: 'Ikon 🚌' }))
    expect(onChange).toHaveBeenCalledWith('🚌')
    expect(onChange).toHaveBeenCalledTimes(1)
  })

  it('ikon terpilih bertanda aria-pressed', () => {
    const { rerender } = render(<IconPicker value="🛒" onChange={() => {}} />)
    expect(screen.getByRole('button', { name: 'Ikon 🛒' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(screen.getByRole('button', { name: 'Ikon 🍚' })).toHaveAttribute(
      'aria-pressed',
      'false',
    )
    rerender(<IconPicker value={null} onChange={() => {}} />)
    expect(
      screen.getByRole('button', { name: `Ikon ${CATEGORY_ICONS[0]}` }),
    ).toHaveAttribute('aria-pressed', 'true')
  })
})
