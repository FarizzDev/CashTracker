import type { ReactNode } from 'react'
import { cx } from '../lib/cx'
import './ui.css'
import './empty-state.css'

export interface EmptyStateProps {
  /** Ikon dekoratif (emoji atau svg). */
  icon?: ReactNode
  title: ReactNode
  /** Teks penjelas di bawah judul. */
  children?: ReactNode
  /** Tombol aksi utama, mis. <Button>. */
  action?: ReactNode
  className?: string
}

export function EmptyState({
  icon,
  title,
  children,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div className={cx('ui-empty', className)}>
      {icon && (
        <div className="ui-empty__icon" aria-hidden="true">
          {icon}
        </div>
      )}
      <h2 className="ui-empty__title">{title}</h2>
      {children && <p className="ui-empty__text">{children}</p>}
      {action && <div className="ui-empty__action">{action}</div>}
    </div>
  )
}
