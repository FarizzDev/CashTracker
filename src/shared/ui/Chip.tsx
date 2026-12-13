import type { ButtonHTMLAttributes } from 'react'
import { cx } from '../lib/cx'
import './ui.css'

export interface ChipProps extends Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  'aria-pressed'
> {
  /**
   * Chip pilihan: true = aktif, false = tidak aktif.
   * Dikosongkan untuk chip aksi biasa (mis. "+ Baru").
   */
  on?: boolean
}

export function Chip({
  on,
  type = 'button',
  className,
  children,
  ...rest
}: ChipProps) {
  return (
    <button
      type={type}
      aria-pressed={on}
      className={cx('ui-chip', className)}
      {...rest}
    >
      {on && <span aria-hidden="true">✓</span>}
      {children}
    </button>
  )
}
