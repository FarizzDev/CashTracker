import { useRef, type KeyboardEvent } from 'react'
import { cx } from '../lib/cx'
import './ui.css'

export interface SegmentedOption<T extends string> {
  value: T
  label: string
}

export interface SegmentedProps<T extends string> {
  /** Nama grup untuk pembaca layar, mis. "Tipe transaksi". */
  label: string
  options: readonly [SegmentedOption<T>, SegmentedOption<T>]
  value: T
  onChange: (value: T) => void
  className?: string
}

export function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
  className,
}: SegmentedProps<T>) {
  const refs = useRef<(HTMLButtonElement | null)[]>([])

  function handleKeyDown(e: KeyboardEvent<HTMLButtonElement>, index: number) {
    let next: number
    switch (e.key) {
      case 'ArrowLeft':
      case 'ArrowUp':
        next = (index + options.length - 1) % options.length
        break
      case 'ArrowRight':
      case 'ArrowDown':
        next = (index + 1) % options.length
        break
      case 'Home':
        next = 0
        break
      case 'End':
        next = options.length - 1
        break
      default:
        return
    }
    e.preventDefault()
    onChange(options[next].value)
    refs.current[next]?.focus()
  }

  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={cx('ui-seg', className)}
    >
      {options.map((opt, i) => {
        const checked = opt.value === value
        return (
          <button
            key={opt.value}
            ref={(node) => {
              refs.current[i] = node
            }}
            type="button"
            role="radio"
            aria-checked={checked}
            tabIndex={checked ? 0 : -1}
            className="ui-seg__opt"
            onClick={() => onChange(opt.value)}
            onKeyDown={(e) => handleKeyDown(e, i)}
          >
            {checked && <span aria-hidden="true">✓</span>}
            {opt.label}
          </button>
        )
      })}
    </div>
  )
}
