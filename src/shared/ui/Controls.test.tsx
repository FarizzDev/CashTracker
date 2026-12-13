import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { Alert } from './Alert'
import { Badge } from './Badge'
import { Card } from './Card'
import { Chip } from './Chip'
import { Segmented } from './Segmented'

type Kind = 'out' | 'in'

function SegmentedHarness({ onChange }: { onChange?: (v: Kind) => void }) {
  const [value, setValue] = useState<Kind>('out')
  return (
    <Segmented
      label="Tipe transaksi"
      value={value}
      onChange={(v) => {
        setValue(v)
        onChange?.(v)
      }}
      options={[
        { value: 'out', label: 'Pengeluaran' },
        { value: 'in', label: 'Pemasukan' },
      ]}
    />
  )
}

describe('Segmented', () => {
  it('radiogroup dengan 2 radio dan satu terpilih', () => {
    render(<SegmentedHarness />)
    expect(
      screen.getByRole('radiogroup', { name: 'Tipe transaksi' }),
    ).toBeInTheDocument()
    const radios = screen.getAllByRole('radio')
    expect(radios).toHaveLength(2)
    expect(screen.getByRole('radio', { name: /Pengeluaran/ })).toBeChecked()
    expect(screen.getByRole('radio', { name: /Pemasukan/ })).not.toBeChecked()
  })

  it('klik memilih opsi dan memanggil onChange', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<SegmentedHarness onChange={onChange} />)
    await user.click(screen.getByRole('radio', { name: 'Pemasukan' }))
    expect(onChange).toHaveBeenCalledWith('in')
    expect(screen.getByRole('radio', { name: /Pemasukan/ })).toBeChecked()
  })

  it('panah memindahkan pilihan dan fokus; hanya yang terpilih bisa di-Tab', async () => {
    const user = userEvent.setup()
    render(<SegmentedHarness />)
    const out = screen.getByRole('radio', { name: /Pengeluaran/ })
    const inc = screen.getByRole('radio', { name: 'Pemasukan' })
    expect(out).toHaveAttribute('tabindex', '0')
    expect(inc).toHaveAttribute('tabindex', '-1')
    out.focus()
    await user.keyboard('{ArrowRight}')
    expect(screen.getByRole('radio', { name: /Pemasukan/ })).toBeChecked()
    expect(screen.getByRole('radio', { name: /Pemasukan/ })).toHaveFocus()
    await user.keyboard('{ArrowLeft}')
    expect(screen.getByRole('radio', { name: /Pengeluaran/ })).toBeChecked()
  })
})

describe('Chip', () => {
  it('on/off lewat aria-pressed', () => {
    const { rerender } = render(<Chip on={false}>Masuk</Chip>)
    expect(screen.getByRole('button', { name: 'Masuk' })).toHaveAttribute(
      'aria-pressed',
      'false',
    )
    rerender(<Chip on>Masuk</Chip>)
    expect(screen.getByRole('button', { name: /Masuk/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })

  it('chip aksi tanpa on tidak punya aria-pressed', () => {
    render(<Chip>+ Baru</Chip>)
    expect(screen.getByRole('button', { name: '+ Baru' })).not.toHaveAttribute(
      'aria-pressed',
    )
  })

  it('memanggil onClick', async () => {
    const user = userEvent.setup()
    const onClick = vi.fn()
    render(<Chip onClick={onClick}>Semua</Chip>)
    await user.click(screen.getByRole('button', { name: 'Semua' }))
    expect(onClick).toHaveBeenCalledOnce()
  })
})

describe('Badge', () => {
  it.each([
    ['ok', 'Aman'],
    ['warn', 'Hampir habis · 92%'],
    ['over', 'Terlewati'],
  ] as const)('status %s membawa label teks', (status, text) => {
    render(<Badge status={status}>{text}</Badge>)
    const badge = screen.getByText(text).closest('.ui-badge')
    expect(badge).toHaveClass(`ui-badge--${status}`)
    expect(badge).toHaveTextContent(text)
  })
})

describe('Alert', () => {
  it('bad memakai role=alert', () => {
    render(<Alert variant="bad">Anggaran Hiburan sudah terlewati.</Alert>)
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Anggaran Hiburan sudah terlewati.',
    )
  })

  it('info (default) memakai role=note, bukan alert', () => {
    render(<Alert>Data hanya tersimpan di HP ini.</Alert>)
    expect(screen.getByRole('note')).toHaveTextContent(
      'Data hanya tersimpan di HP ini.',
    )
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})

describe('Card', () => {
  it('merender isi dan mendukung elemen lain', () => {
    render(
      <Card as="section" aria-label="Ringkasan">
        Isi kartu
      </Card>,
    )
    const card = screen.getByRole('region', { name: 'Ringkasan' })
    expect(card).toHaveClass('ui-card')
    expect(card.tagName).toBe('SECTION')
    expect(card).toHaveTextContent('Isi kartu')
  })
})
