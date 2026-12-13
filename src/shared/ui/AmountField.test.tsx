import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { AmountField } from './AmountField'

function Harness({
  initial = null,
  onValue,
  error,
}: {
  initial?: number | null
  onValue?: (v: number | null) => void
  error?: string
}) {
  const [value, setValue] = useState<number | null>(initial)
  return (
    <AmountField
      label="Nominal (Rp)"
      value={value}
      error={error}
      onValueChange={(v) => {
        setValue(v)
        onValue?.(v)
      }}
    />
  )
}

const input = () => screen.getByLabelText('Nominal (Rp)') as HTMLInputElement

describe('AmountField', () => {
  it('memformat ribuan dengan titik saat mengetik', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    await user.type(input(), '1234567')
    expect(input()).toHaveValue('1.234.567')
  })

  it('mengeluarkan nilai integer rupiah', async () => {
    const user = userEvent.setup()
    const onValue = vi.fn()
    render(<Harness onValue={onValue} />)
    await user.type(input(), '35000')
    expect(input()).toHaveValue('35.000')
    const last = onValue.mock.calls.at(-1)?.[0]
    expect(last).toBe(35000)
    expect(Number.isInteger(last)).toBe(true)
  })

  it('mengabaikan karakter non-angka', async () => {
    const user = userEvent.setup()
    const onValue = vi.fn()
    render(<Harness onValue={onValue} />)
    await user.type(input(), 'a1,5.0x00')
    expect(input()).toHaveValue('15.000')
    expect(onValue.mock.calls.at(-1)?.[0]).toBe(15000)
  })

  it('menghapus angka memperbarui format dan nilai; kosong → null', async () => {
    const user = userEvent.setup()
    const onValue = vi.fn()
    render(<Harness initial={1000} onValue={onValue} />)
    expect(input()).toHaveValue('1.000')
    await user.click(input())
    await user.keyboard('{End}{Backspace}')
    expect(input()).toHaveValue('100')
    expect(onValue.mock.calls.at(-1)?.[0]).toBe(100)
    await user.keyboard('{Backspace}{Backspace}{Backspace}')
    expect(input()).toHaveValue('')
    expect(onValue.mock.calls.at(-1)?.[0]).toBeNull()
  })

  it('menampilkan nilai awal terformat dan nol sebagai "0"', () => {
    const { unmount } = render(<Harness initial={5000000} />)
    expect(input()).toHaveValue('5.000.000')
    unmount()
    render(<Harness initial={0} />)
    expect(input()).toHaveValue('0')
  })

  it('memakai keypad angka dan awalan Rp', () => {
    render(<Harness />)
    expect(input()).toHaveAttribute('inputmode', 'numeric')
    expect(input()).toHaveAttribute('type', 'text')
  })

  it('mendukung state error', () => {
    render(<Harness error="Nominal harus lebih dari 0." />)
    expect(input()).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Nominal harus lebih dari 0.',
    )
  })
})
