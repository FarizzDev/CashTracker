import { fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DateGroupHeader } from './DateGroupHeader'
import { DatePicker } from './DatePicker'
import { MonthPicker } from './MonthPicker'
const uiCss = (
  import.meta.glob('/src/shared/ui/ui.css', {
    query: '?raw',
    import: 'default',
    eager: true,
  }) as Record<string, string>
)['/src/shared/ui/ui.css']

function cssRule(selector: string): string {
  const start = uiCss.indexOf(`${selector} {`)
  expect(start, selector).toBeGreaterThan(-1)
  const open = uiCss.indexOf('{', start)
  const close = uiCss.indexOf('}', open)
  return uiCss.slice(open + 1, close)
}

function MonthHarness({
  initial = '2026-12',
  max,
}: {
  initial?: string
  max?: string
}) {
  const [value, setValue] = useState(initial)
  return (
    <>
      <MonthPicker value={value} onChange={setValue} max={max} />
      <output data-testid="month-value">{value}</output>
    </>
  )
}

describe('MonthPicker', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 11, 13))
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('label Indonesia dan panah berikutnya berhenti di bulan berjalan', () => {
    render(<MonthHarness />)
    expect(screen.getByText('Desember 2026')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Bulan berikutnya' }),
    ).toBeDisabled()
    expect(
      screen.getByRole('button', { name: 'Bulan sebelumnya' }),
    ).toBeEnabled()
  })

  it('panah mengubah bulan dan menghormati batas', () => {
    render(<MonthHarness />)
    fireEvent.click(screen.getByRole('button', { name: 'Bulan sebelumnya' }))
    expect(screen.getByTestId('month-value')).toHaveTextContent('2026-11')
    expect(screen.getByText('November 2026')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Bulan berikutnya' }),
    ).toBeEnabled()

    fireEvent.click(screen.getByRole('button', { name: 'Bulan berikutnya' }))
    expect(screen.getByTestId('month-value')).toHaveTextContent('2026-12')
    expect(
      screen.getByRole('button', { name: 'Bulan berikutnya' }),
    ).toBeDisabled()
  })

  it('menyeberang tahun saat mundur dari Januari', () => {
    render(<MonthHarness initial="2027-01" max="2027-06" />)
    fireEvent.click(screen.getByRole('button', { name: 'Bulan sebelumnya' }))
    expect(screen.getByText('Desember 2026')).toBeInTheDocument()
    expect(screen.getByTestId('month-value')).toHaveTextContent('2026-12')
  })

  it('max bisa ditimpa', () => {
    render(<MonthHarness initial="2026-03" max="2026-03" />)
    expect(
      screen.getByRole('button', { name: 'Bulan berikutnya' }),
    ).toBeDisabled()
  })

  it('panah berukuran 48dp dari token', () => {
    const rule = cssRule('.ui-month__arrow')
    expect(rule).toContain('width: var(--touch-min)')
    expect(rule).toContain('height: var(--touch-min)')
  })
})

function DateHarness() {
  const [value, setValue] = useState('2026-12-13')
  return (
    <>
      <DatePicker
        label="Tanggal"
        value={value}
        onChange={(event) => setValue(event.target.value)}
      />
      <output data-testid="date-value">{value}</output>
    </>
  )
}

describe('DatePicker', () => {
  it('input type=date dengan label dan nilai YYYY-MM-DD', () => {
    render(<DateHarness />)
    const input = screen.getByLabelText('Tanggal')
    expect(input).toHaveAttribute('type', 'date')
    expect(input).toHaveValue('2026-12-13')
  })

  it('nilai keluar dalam format YYYY-MM-DD', () => {
    render(<DateHarness />)
    const input = screen.getByLabelText('Tanggal')
    fireEvent.change(input, { target: { value: '2027-01-05' } })
    expect(screen.getByTestId('date-value')).toHaveTextContent('2027-01-05')
  })
})

describe('DateGroupHeader', () => {
  it('caption huruf besar dengan warna text-2', () => {
    render(<DateGroupHeader>12 Desember 2026</DateGroupHeader>)
    const heading = screen.getByRole('heading', { name: '12 Desember 2026' })
    expect(heading).toHaveClass('ui-date-group')
    expect(heading.tagName).toBe('H3')

    const rule = cssRule('.ui-date-group')
    expect(rule).toContain('text-transform: uppercase')
    expect(rule).toContain('color: var(--c-text-2)')
    expect(rule).toContain('font-size: var(--fs-caption)')
  })
})
