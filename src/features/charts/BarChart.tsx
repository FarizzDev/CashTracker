import { cx } from '../../shared/lib/cx'
import { formatThousands } from '../../shared/lib/money'
import {
  barChartRows,
  type BarChartColor,
  type BarChartItem,
} from './barChartData'
import './BarChart.css'

export type { BarChartColor, BarChartItem, BarChartRow } from './barChartData'

export interface BarChartProps {
  items: readonly BarChartItem[]
  /** Label seri utama di legenda (opsional, hanya bila ada seri pembanding). */
  seriesLabel?: string
  /** Label seri pembanding di legenda dan ringkasan a11y (opsional). */
  compareLabel?: string
  /** Ringkasan a11y; dibuat otomatis dari data bila kosong. */
  ariaLabel?: string
  /** Format nilai tertulis; default pemisah ribuan. */
  formatValue?: (value: number) => string
  /**
   * Bila diisi, tiap baris menjadi tombol yang bisa diketuk (mis. drill-down
   * ke daftar transaksi). Indeks mengikuti urutan `items`.
   */
  onSelect?: (item: BarChartItem, index: number) => void
  className?: string
}

/**
 * Lebar batang (persen, presisi penuh, 0..100). Dipisah dari persentase label
 * supaya batang bernilai kecil tidak hilang karena pembulatan.
 */
function barWidth(value: number, total: number): number {
  if (total <= 0) return 0
  const width = (value * 100) / total
  return Math.min(100, Math.max(0, width))
}

/**
 * Bar chart horizontal tanpa library: nama, nilai, dan persen selalu tertulis
 * di samping batang. Mendukung satu seri atau sepasang batang (seri pembanding
 * berpola garis). Hanya memakai token teal/rose/abu dari theme.css.
 */
export function BarChart({
  items,
  seriesLabel,
  compareLabel,
  ariaLabel,
  formatValue = formatThousands,
  onSelect,
  className,
}: BarChartProps) {
  const rows = barChartRows(items)
  const hasCompare = rows.some((row) => row.compare !== null)
  const total = rows.reduce(
    (sum, row) => sum + row.value + (row.compare ?? 0),
    0,
  )

  const summary = rows
    .map((row) => {
      const parts = [
        `${row.label}: ${formatValue(row.value)} (${row.percent}%)`,
      ]
      if (row.compare !== null) {
        parts.push(
          `${compareLabel ?? 'pembanding'}: ${formatValue(row.compare)} (${row.comparePercent ?? 0}%)`,
        )
      }
      return parts.join(', ')
    })
    .join('; ')

  const label = ariaLabel?.trim()
    ? ariaLabel
    : rows.length > 0
      ? `Grafik batang: ${summary}`
      : 'Grafik batang kosong'

  function valueText(amount: number, color: BarChartColor, percent: number) {
    return (
      <span className={cx('bar-chart__value', `bar-chart__value--${color}`)}>
        {formatValue(amount)}
        <span aria-hidden="true"> · </span>
        <span>{percent}%</span>
      </span>
    )
  }

  return (
    <figure
      role="img"
      aria-label={label}
      className={cx('bar-chart', className)}
    >
      {hasCompare && (seriesLabel || compareLabel) && (
        <figcaption className="bar-chart__legend">
          {seriesLabel && (
            <span className="bar-chart__legend-item">
              <span className="bar-chart__swatch" aria-hidden="true" />
              {seriesLabel}
            </span>
          )}
          {compareLabel && (
            <span className="bar-chart__legend-item">
              <span
                className="bar-chart__swatch bar-chart__swatch--pattern"
                aria-hidden="true"
              />
              {compareLabel}
            </span>
          )}
        </figcaption>
      )}
      {rows.length === 0 ? (
        <p className="bar-chart__empty">Belum ada data grafik.</p>
      ) : (
        <ul className="bar-chart__list">
          {rows.map((row, index) => {
            const content = (
              <>
                <div className="bar-chart__head">
                  <span className="bar-chart__label">{row.label}</span>
                  <span className="bar-chart__values">
                    {valueText(row.value, row.color, row.percent)}
                    {row.compare !== null &&
                      valueText(
                        row.compare,
                        row.compareColor,
                        row.comparePercent ?? 0,
                      )}
                  </span>
                </div>
                <div className="bar-chart__track">
                  <div
                    className={cx(
                      'bar-chart__bar',
                      `bar-chart__bar--${row.color}`,
                    )}
                    style={{ width: `${barWidth(row.value, total)}%` }}
                  />
                </div>
                {row.compare !== null && (
                  <div className="bar-chart__track">
                    <div
                      className={cx(
                        'bar-chart__bar',
                        'bar-chart__bar--pattern',
                        `bar-chart__bar--${row.compareColor}`,
                      )}
                      style={{ width: `${barWidth(row.compare, total)}%` }}
                    />
                  </div>
                )}
              </>
            )
            return (
              <li key={`${row.label}-${index}`}>
                {onSelect ? (
                  <button
                    type="button"
                    className="bar-chart__row bar-chart__row--action"
                    onClick={() => onSelect(items[index], index)}
                  >
                    {content}
                  </button>
                ) : (
                  <div className="bar-chart__row">{content}</div>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </figure>
  )
}
