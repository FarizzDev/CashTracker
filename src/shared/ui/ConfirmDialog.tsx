import { useId, useRef, type ReactNode } from 'react'
import { cx } from '../lib/cx'
import { Button } from './Button'
import {
  trapTabKey,
  useAndroidBack,
  useFocusTrap,
  useScrollLock,
} from './overlay'
import './ui.css'

export interface ConfirmDialogProps {
  open: boolean
  title: ReactNode
  /** Teks penjelas di bawah judul. */
  children?: ReactNode
  confirmLabel?: string
  cancelLabel?: string
  /** Aksi utama memakai gaya bahaya (merah). */
  danger?: boolean
  onConfirm: () => void
  onCancel: () => void
  className?: string
}

export function ConfirmDialog({
  open,
  title,
  children,
  confirmLabel = 'Ya',
  cancelLabel = 'Batal',
  danger = false,
  onConfirm,
  onCancel,
  className,
}: ConfirmDialogProps) {
  const panelRef = useRef<HTMLDivElement | null>(null)
  const titleId = useId()
  const textId = useId()

  useFocusTrap(panelRef, open)
  useScrollLock(open)
  useAndroidBack(open, onCancel)

  if (!open) return null

  return (
    <div className="ui-dialog">
      <div className="ui-dialog__backdrop" aria-hidden="true" onClick={onCancel} />
      <div
        ref={panelRef}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={children ? textId : undefined}
        tabIndex={-1}
        className={cx('ui-dialog__panel', className)}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            event.stopPropagation()
            onCancel()
            return
          }
          trapTabKey(event)
        }}
      >
        <h2 id={titleId} className="ui-dialog__title">
          {title}
        </h2>
        {children && (
          <div id={textId} className="ui-dialog__text">
            {children}
          </div>
        )}
        <div className="ui-dialog__actions">
          <Button variant="secondary" block onClick={onCancel}>
            {cancelLabel}
          </Button>
          <Button
            variant={danger ? 'danger' : 'primary'}
            block
            onClick={onConfirm}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  )
}
