import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { BarChart, type BarChartItem } from './BarChart'

function barWidths(container: HTMLElement): number[] {
  return Array.from(
    container.querySelectorAll<HTMLElement>('.bar-chart__bar'),
  ).map((bar) => parseFloat(bar.style.width))
}

function valueTexts(container: HTMLElement): (string | null)[] {
  return Array.from(
    container.querySelectorAll<HTMLElement>('.bar-chart__value'),
  ).map((node) => node.textContent)
}

describe('BarChart', () => {
  it('nilai nol: batang 0%, persen 0%, total kosong tidak membagi nol', () => {
    const items: BarChartItem[] = [{ label: 'Makan', value: 0 }]
    const { container } = render(<BarChart items={items} />)

    expect(screen.getByRole('img')).toHaveAccessibleName(
      'Grafik batang: Makan: 0 (0%)',
    )
    expect(barWidths(container)).toEqual([0])
    expect(valueTexts(container)).toEqual(['0 · 0%'])
  })

  it('menjepit nilai negatif dan bukan angka menjadi 0', () => {
    const items: BarChartItem[] = [
      { label: 'A', value: -5000 },
      { label: 'B', value: Number.NaN },
    ]
    const { container } = render(<BarChart items={items} />)

    expect(barWidths(container)).toEqual([0, 0])
    expect(valueTexts(container)).toEqual(['0 · 0%', '0 · 0%'])
  })

  it('satu item: batang penuh 100%', () => {
    const items: BarChartItem[] = [{ label: 'Makan', value: 50000 }]
    const { container } = render(<BarChart items={items} />)

    expect(barWidths(container)).toEqual([100])
    expect(valueTexts(container)).toEqual(['50.000 · 100%'])
    expect(screen.getByRole('img')).toHaveAccessibleName(
      'Grafik batang: Makan: 50.000 (100%)',
    )
  })

  it('teks persen mengikuti porsi masing-masing batang', () => {
    const items: BarChartItem[] = [
      { label: 'Makan', value: 75000 },
      { label: 'Transport', value: 25000 },
    ]
    const { container } = render(<BarChart items={items} />)

    expect(valueTexts(container)).toEqual(['75.000 · 75%', '25.000 · 25%'])
    expect(barWidths(container)).toEqual([75, 25])
  })

  it('dua seri: batang utama dan pembanding, legenda, serta ringkasan a11y', () => {
    const items: BarChartItem[] = [
      { label: 'Makan', value: 100000, compareValue: 50000 },
    ]
    const { container } = render(
      <BarChart
        items={items}
        seriesLabel="Bulan ini"
        compareLabel="Bulan lalu"
      />,
    )

    expect(barWidths(container).map(Math.round)).toEqual([67, 33])
    expect(valueTexts(container)).toEqual(['100.000 · 67%', '50.000 · 33%'])
    expect(screen.getByText('Bulan ini')).toBeInTheDocument()
    expect(screen.getByText('Bulan lalu')).toBeInTheDocument()
    expect(screen.getByRole('img')).toHaveAccessibleName(
      'Grafik batang: Makan: 100.000 (67%), Bulan lalu: 50.000 (33%)',
    )
  })

  it('item tanpa compareValue tidak mendapat batang kedua', () => {
    const items: BarChartItem[] = [
      { label: 'Makan', value: 100000, compareValue: 50000 },
      { label: 'Transport', value: 50000 },
    ]
    const { container } = render(<BarChart items={items} />)

    const rows = container.querySelectorAll('.bar-chart__row')
    expect(rows[0]?.querySelectorAll('.bar-chart__bar')).toHaveLength(2)
    expect(rows[1]?.querySelectorAll('.bar-chart__bar')).toHaveLength(1)
  })

  it('kosong: pesan kosong dan ringkasan a11y', () => {
    const { container } = render(<BarChart items={[]} />)

    expect(screen.getByRole('img')).toHaveAccessibleName('Grafik batang kosong')
    expect(screen.getByText('Belum ada data grafik.')).toBeInTheDocument()
    expect(container.querySelectorAll('.bar-chart__bar')).toHaveLength(0)
  })

  it('menghormati ariaLabel, formatValue, dan className kustom', () => {
    const items: BarChartItem[] = [{ label: 'Makan', value: 50000 }]
    const { container } = render(
      <BarChart
        items={items}
        ariaLabel="Pengeluaran per kategori"
        formatValue={(value) => `Rp ${value}`}
        className="ringkasan-grafik"
      />,
    )

    expect(screen.getByRole('img')).toHaveAccessibleName(
      'Pengeluaran per kategori',
    )
    expect(container.firstChild).toHaveClass('bar-chart', 'ringkasan-grafik')
    expect(valueTexts(container)).toEqual(['Rp 50000 · 100%'])
  })

  it('onSelect: baris jadi tombol dan memanggil callback dengan item + indeks', async () => {
    const user = userEvent.setup()
    const onSelect = vi.fn()
    const items: BarChartItem[] = [
      { label: 'Makan', value: 100000 },
      { label: 'Transport', value: 25000 },
    ]
    const { container } = render(<BarChart items={items} onSelect={onSelect} />)

    const buttons = container.querySelectorAll<HTMLButtonElement>(
      'button.bar-chart__row',
    )
    expect(buttons).toHaveLength(2)
    expect(container.querySelector('.bar-chart__row--action')).not.toBeNull()

    await user.click(buttons[1]!)

    expect(onSelect).toHaveBeenCalledExactlyOnceWith(items[1], 1)
  })

  it('tanpa onSelect: baris bukan tombol', () => {
    const { container } = render(
      <BarChart items={[{ label: 'Makan', value: 1000 }]} />,
    )

    expect(container.querySelector('button.bar-chart__row')).toBeNull()
  })
})
