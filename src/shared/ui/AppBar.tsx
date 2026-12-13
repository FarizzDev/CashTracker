import type { ReactNode } from 'react'
import { cx } from '../lib/cx'
import { ChevronLeftIcon } from './icons'
import './ui.css'

export interface AppBarProps {
  title: ReactNode
  /** Tampilkan tombol kembali bila diisi. */
  onBack?: () => void
  /** Label aksesibilitas tombol kembali. */
  backLabel?: string
  /** Aksi di kanan (mis. tombol atau chip). */
  action?: ReactNode
  /** Tempel di atas saat konten di-scroll. */
  sticky?: boolean
  className?: string
}

export function AppBar({
  title,
  onBack,
  backLabel = 'Kembali',
  action,
  sticky = false,
  className,
}: AppBarProps) {
  return (
    <header
      className={cx('ui-appbar', sticky && 'ui-appbar--sticky', className)}
    >
      {onBack ? (
        <button
          type="button"
          className="ui-appbar__back"
          aria-label={backLabel}
          onClick={onBack}
        >
          <ChevronLeftIcon />
        </button>
      ) : (
        <span className="ui-appbar__slot" aria-hidden="true" />
      )}
      <h1 className="ui-appbar__title">{title}</h1>
      <div className="ui-appbar__slot ui-appbar__slot--end">{action}</div>
    </header>
  )
}
