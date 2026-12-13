import { cx } from '../lib/cx'
import { addMonths, monthLabel, toYearMonth } from './date'
import { ChevronLeftIcon, ChevronRightIcon } from './icons'
import './ui.css'

export interface MonthPickerProps {
  /** Bulan terpilih, format YYYY-MM. */
  value: string
  onChange: (value: string) => void
  /** Batas atas; default bulan berjalan. */
  max?: string
  /** Label grup untuk pembaca layar. */
  label?: string
  className?: string
}

export function MonthPicker({
  value,
  onChange,
  max,
  label = 'Pilih bulan',
  className,
}: MonthPickerProps) {
  const limit = max ?? toYearMonth(new Date())
  const previous = addMonths(value, -1)
  const next = addMonths(value, 1)

  return (
    <div role="group" aria-label={label} className={cx('ui-month', className)}>
      <button
        type="button"
        className="ui-month__arrow"
        aria-label="Bulan sebelumnya"
        onClick={() => onChange(previous)}
      >
        <ChevronLeftIcon />
      </button>
      <span className="ui-month__label" aria-live="polite">
        {monthLabel(value)}
      </span>
      <button
        type="button"
        className="ui-month__arrow"
        aria-label="Bulan berikutnya"
        disabled={next > limit}
        onClick={() => onChange(next)}
      >
        <ChevronRightIcon />
      </button>
    </div>
  )
}
