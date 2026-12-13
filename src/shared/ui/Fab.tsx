import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { cx } from '../lib/cx'
import './ui.css'

export interface FabProps extends Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  'children' | 'aria-label'
> {
  /** Label aksesibilitas (wajib: FAB hanya berisi ikon). */
  label: string
  /** Tempel di kanan bawah layar. Matikan untuk pratinjau. */
  fixed?: boolean
  icon?: ReactNode
}

function PlusIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M12 5v14M5 12h14"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </svg>
  )
}

export function Fab({
  label,
  fixed = true,
  icon,
  type = 'button',
  className,
  ...rest
}: FabProps) {
  return (
    <button
      type={type}
      aria-label={label}
      className={cx('ui-fab', fixed && 'ui-fab--fixed', className)}
      {...rest}
    >
      {icon ?? <PlusIcon />}
    </button>
  )
}
