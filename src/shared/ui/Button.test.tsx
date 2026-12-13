import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Button } from './Button'
import { Fab } from './Fab'

describe('Button', () => {
  it.each(['primary', 'secondary', 'danger', 'text'] as const)(
    'varian %s',
    (variant) => {
      render(<Button variant={variant}>Aksi</Button>)
      expect(screen.getByRole('button', { name: 'Aksi' })).toHaveClass(
        'ui-btn',
        `ui-btn--${variant}`,
      )
    },
  )

  it('default primary, type button, dan block', () => {
    render(<Button block>Simpan</Button>)
    const btn = screen.getByRole('button', { name: 'Simpan' })
    expect(btn).toHaveClass('ui-btn--primary', 'ui-btn--block')
    expect(btn).toHaveAttribute('type', 'button')
  })

  it('disabled tidak memicu klik', async () => {
    const user = userEvent.setup()
    const onClick = vi.fn()
    render(
      <Button disabled onClick={onClick}>
        Simpan
      </Button>,
    )
    await user.click(screen.getByRole('button', { name: 'Simpan' }))
    expect(onClick).not.toHaveBeenCalled()
    expect(screen.getByRole('button')).toBeDisabled()
  })
})

describe('Fab', () => {
  it('punya label aksesibilitas dan memicu klik', async () => {
    const user = userEvent.setup()
    const onClick = vi.fn()
    render(<Fab label="Tambah transaksi" onClick={onClick} />)
    await user.click(screen.getByRole('button', { name: 'Tambah transaksi' }))
    expect(onClick).toHaveBeenCalledOnce()
  })

  it('fixed secara default; bisa dimatikan', () => {
    const { rerender } = render(<Fab label="Tambah" />)
    expect(screen.getByRole('button')).toHaveClass('ui-fab--fixed')
    rerender(<Fab label="Tambah" fixed={false} />)
    expect(screen.getByRole('button')).not.toHaveClass('ui-fab--fixed')
  })
})
