import { useId, type CSSProperties } from 'react'
import { cx } from '../../shared/lib/cx'
import { formatRupiah } from '../../shared/lib/money'
import {
  DONUT_PALETTE_SIZE,
  badgeDelta,
  deltaLabel,
  deltaStatus,
  donutModel,
  type DonutSegment,
  type DonutSegmentInput,
} from './donutData'
import './DonutChart.css'

export type DonutMode = 'keluar' | 'masuk'

export interface DonutChartProps {
  items: readonly DonutSegmentInput[]
  /** Total mode aktif bulan ini (nominal) untuk label tengah. */
  total: number
  /** Total mode aktif bulan lalu; 0 menyembunyikan teks delta. */
  previousTotal?: number
  /** Nominal per kategori bulan lalu (kunci sama dengan items). */
  previousItems?: readonly DonutSegmentInput[]
  /** Mode aktif: memengaruhi makna delta (pengeluaran naik = buruk). */
  mode: DonutMode
  /** Label a11y untuk inti donat, mis. "Pengeluaran per kategori". */
  label: string
  /** Format nominal; default formatRupiah. */
  formatValue?: (value: number) => string
  /** Ketuk kartu kategori (drill-down); menerima kunci kategori. */
  onSelectCategory?: (key: string) => void
  className?: string
}

const RADIUS = 42
const CIRCUMFERENCE = 2 * Math.PI * RADIUS
/** Gap antar segmen sebagai fraksi keliling. */
const GAP = 0.008
/** Pangsa minimal agar ikon di dalam segmen tidak berdesakan. */
const ICON_MIN_SHARE = 0.07
/** Panjang teks nominal maksimal sebelum ukuran huruf tengah diperkecil. */
const COMPACT_TOTAL_LENGTH = 13

/** Custom property CSS lewat style tanpa cast `any`. */
function cssVars(vars: Record<string, string | number>): CSSProperties {
  return vars as CSSProperties
}

/** Titik tengah busur sebuah segmen (koordinat viewBox 0..100). */
function midPoint(segment: DonutSegment): { x: number; y: number } {
  const angle =
    (segment.offset + segment.length / 2) * 2 * Math.PI - Math.PI / 2
  return {
    x: 50 + Math.cos(angle) * RADIUS,
    y: 50 + Math.sin(angle) * RADIUS,
  }
}

/**
 * Donat kategori tanpa library: segmen `<circle>` dengan
 * stroke-dasharray/dashoffset (beranimasi lewat CSS saat mode atau bulan
 * berubah), gap antar segmen, ikon di segmen besar, total + delta di tengah,
 * dan kartu kategori di bawah yang bisa diketuk untuk drill-down.
 */
export function DonutChart({
  items,
  total,
  previousTotal = 0,
  previousItems = [],
  mode,
  label,
  formatValue = formatRupiah,
  onSelectCategory,
  className,
}: DonutChartProps) {
  const titleId = useId()
  const { segments } = donutModel(items, DONUT_PALETTE_SIZE)
  const largest = segments[0]?.value ?? 0
  const previousByKey = new Map(
    previousItems.map((item) => [item.key, item.value]),
  )

  const centerDelta = deltaLabel(total, previousTotal, formatValue)
  const centerStatus = deltaStatus(centerDelta, mode)
  const totalText = formatValue(total)

  const summary = segments
    .map((segment) => `${segment.label}: ${formatValue(segment.value)}`)
    .join('; ')
  const title =
    segments.length > 0
      ? `${label}: ${totalText}. ${summary}${
          centerDelta ? `. ${centerDelta.text}` : ''
        }`
      : `${label}: belum ada data bulan ini`

  return (
    <div className={cx('charts-donut', className)}>
      <div className="charts-donut__figure">
        <svg
          viewBox="0 0 100 100"
          role="img"
          aria-labelledby={titleId}
          className="charts-donut__svg"
        >
          <title id={titleId}>{title}</title>
          <circle
            className="charts-donut__track"
            cx="50"
            cy="50"
            r={RADIUS}
            fill="none"
            strokeWidth="16"
          />
          {segments.map((segment, index) => {
            const visible = Math.max(
              segment.length * CIRCUMFERENCE - CIRCUMFERENCE * GAP,
              0,
            )
            const dash = `${visible} ${CIRCUMFERENCE - visible}`
            const offset = -segment.offset * CIRCUMFERENCE
            const point = midPoint(segment)
            return (
              <g key={index}>
                <circle
                  className={cx(
                    'charts-donut__segment',
                    `charts-donut__segment--c${segment.colorIndex}`,
                  )}
                  cx="50"
                  cy="50"
                  r={RADIUS}
                  fill="none"
                  strokeWidth="16"
                  strokeDasharray={dash}
                  strokeDashoffset={offset}
                  transform="rotate(-90 50 50)"
                  style={cssVars({ '--seg-offset': offset })}
                >
                  <title>
                    {segment.label}: {formatValue(segment.value)} (
                    {segment.percent}%)
                  </title>
                </circle>
                {segment.icon && segment.share >= ICON_MIN_SHARE && (
                  <text
                    className="charts-donut__icon-text"
                    x={point.x}
                    y={point.y}
                    textAnchor="middle"
                    dominantBaseline="central"
                    aria-hidden="true"
                  >
                    {segment.icon}
                  </text>
                )}
              </g>
            )
          })}
        </svg>
        <div className="charts-donut__center" aria-hidden="true">
          <p
            className={cx(
              'charts-donut__total',
              totalText.length > COMPACT_TOTAL_LENGTH &&
                'charts-donut__total--compact',
            )}
          >
            {totalText}
          </p>
          {centerDelta && (
            <span
              className={cx(
                'charts-donut__delta',
                `charts-donut__delta--${centerDelta.direction}`,
                `charts-donut__delta--${centerStatus}`,
              )}
            >
              {centerDelta.text}
            </span>
          )}
        </div>
      </div>

      {segments.length === 0 ? (
        <p className="charts-donut__empty">
          {mode === 'masuk'
            ? 'Belum ada pemasukan bulan ini'
            : 'Belum ada pengeluaran bulan ini'}
        </p>
      ) : (
        <ul className="charts-donut__cards">
          {segments.map((segment) => {
            const badge = badgeDelta(
              segment.value,
              previousByKey.get(segment.key) ?? 0,
              formatValue,
            )
            const status = badge ? deltaStatus(badge, mode) : 'neutral'
            const progress = largest > 0 ? (segment.value / largest) * 100 : 0
            return (
              <li key={segment.key}>
                <button
                  type="button"
                  className="charts-donut__card"
                  onClick={() => onSelectCategory?.(segment.key)}
                >
                  <span
                    className={cx(
                      'charts-donut__icon',
                      `charts-donut__icon--c${segment.colorIndex}`,
                    )}
                    aria-hidden="true"
                  >
                    {segment.icon ?? '•'}
                  </span>
                  <span className="charts-donut__body">
                    <span className="charts-donut__row">
                      <span className="charts-donut__name">
                        {segment.label}
                      </span>
                      <span className="charts-donut__amount">
                        {formatValue(segment.value)}
                      </span>
                    </span>
                    <span
                      className="charts-donut__progress"
                      aria-hidden="true"
                    >
                      <span
                        className={cx(
                          'charts-donut__progress-fill',
                          `charts-donut__progress-fill--c${segment.colorIndex}`,
                        )}
                        style={{ width: `${progress}%` }}
                      />
                    </span>
                    <span className="charts-donut__meta">
                      <span className="charts-donut__share">
                        {segment.percent}%
                      </span>
                      {badge && (
                        <span
                          className={cx(
                            'charts-donut__badge',
                            `charts-donut__badge--${status}`,
                          )}
                        >
                          {badge.text}
                        </span>
                      )}
                    </span>
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
