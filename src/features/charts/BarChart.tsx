import { cx } from '../../shared/lib/cx'
import { formatThousands } from '../../shared/lib/money'
import './BarChart.css'

/** Token warna batang yang diizinkan (DS bagian 6): teal, rose, abu. */
export type BarChartColor = 'teal' | 'rose' | 'grey'

export interface BarChartItem {
  label: string
  /** Nilai seri utama (rupiah). Dibulatkan ke integer dan dijepit di 0. */
  value: number
  /** Token warna batang utama; default 'rose' (pengeluaran). */
  color?: BarChartColor
  /** Nilai seri pembanding; bila ada, tampil sebagai batang pasangan berpola. */
  compareValue?: number
  /** Token warna batang pembanding; default 'grey'. */
  compareColor?: BarChartColor
}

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
  className?: string
}

/** Nilai aman untuk grafik: finite, tak negatif, integer rupiah. */
function toAmount(value: number): number {
  return Number.isFinite(value) && value > 0 ? Math.round(value) : 0
}

/**
 * Bagian nilai terhadap total semua batang (semua seri), persen integer.
 * Total kosong -> 0, jadi tidak pernah membagi nol. Pembulatan bisa membuat
 * jumlah persen tidak tepat 100.
 */
function sharePercent(value: number, total: number): number {
  if (total <= 0) return 0
  return Math.round((value * 100) / total)
}

/**
 * Lebar batang (persen, presisi penuh, 0..100). Dipisah dari `sharePercent`
 * supaya batang bernilai kecil tidak hilang karena pembulatan label.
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
  className,
}: BarChartProps) {
  const hasCompare = items.some((item) => item.compareValue !== undefined)
  const rows = items.map((item) => ({
    label: item.label,
    value: toAmount(item.value),
    color: item.color ?? 'rose',
    compare:
      hasCompare && item.compareValue !== undefined
        ? toAmount(item.compareValue)
        : null,
    compareColor: item.compareColor ?? 'grey',
  }))
  const total = rows.reduce(
    (sum, row) => sum + row.value + (row.compare ?? 0),
    0,
  )

  const summary = rows
    .map((row) => {
      const parts = [
        `${row.label}: ${formatValue(row.value)} (${sharePercent(row.value, total)}%)`,
      ]
      if (row.compare !== null) {
        parts.push(
          `${compareLabel ?? 'pembanding'}: ${formatValue(row.compare)} (${sharePercent(row.compare, total)}%)`,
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

  function valueText(amount: number, color: BarChartColor) {
    return (
      <span className={cx('bar-chart__value', `bar-chart__value--${color}`)}>
        {formatValue(amount)}
        <span aria-hidden="true"> · </span>
        <span>{sharePercent(amount, total)}%</span>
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
          {rows.map((row, index) => (
            <li key={`${row.label}-${index}`} className="bar-chart__row">
              <div className="bar-chart__head">
                <span className="bar-chart__label">{row.label}</span>
                <span className="bar-chart__values">
                  {valueText(row.value, row.color)}
                  {row.compare !== null &&
                    valueText(row.compare, row.compareColor)}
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
            </li>
          ))}
        </ul>
      )}
    </figure>
  )
}
