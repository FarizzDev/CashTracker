import {
  useId,
  useRef,
  useState,
  type ReactNode,
  type TouchEvent,
} from 'react'
import { cx } from '../lib/cx'
import {
  trapTabKey,
  useAndroidBack,
  useFocusTrap,
  useScrollLock,
} from './overlay'
import './ui.css'

/** Jarak geser ke bawah (px) yang menutup sheet. */
const SWIPE_CLOSE = 80

export interface BottomSheetProps {
  open: boolean
  onClose: () => void
  title?: ReactNode
  /** Label aksesibilitas bila tidak ada judul. */
  label?: string
  children: ReactNode
  className?: string
}

export function BottomSheet({
  open,
  onClose,
  title,
  label,
  children,
  className,
}: BottomSheetProps) {
  const panelRef = useRef<HTMLDivElement | null>(null)
  const titleId = useId()
  const startY = useRef<number | null>(null)
  const [drag, setDrag] = useState(0)

  useFocusTrap(panelRef, open)
  useScrollLock(open)
  useAndroidBack(open, onClose)

  if (!open) return null

  function handleTouchStart(event: TouchEvent<HTMLDivElement>) {
    startY.current = event.touches[0].clientY
  }

  function handleTouchMove(event: TouchEvent<HTMLDivElement>) {
    if (startY.current === null) return
    setDrag(Math.max(0, event.touches[0].clientY - startY.current))
  }

  function handleTouchEnd(event: TouchEvent<HTMLDivElement>) {
    const start = startY.current
    startY.current = null
    setDrag(0)
    if (start !== null && event.changedTouches[0].clientY - start > SWIPE_CLOSE)
      onClose()
  }

  function handleTouchCancel() {
    startY.current = null
    setDrag(0)
  }

  return (
    <div className="ui-sheet">
      <div className="ui-sheet__backdrop" aria-hidden="true" onClick={onClose} />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={title ? undefined : label}
        aria-labelledby={title ? titleId : undefined}
        tabIndex={-1}
        className={cx('ui-sheet__panel', className)}
        style={drag ? { transform: `translateY(${drag}px)` } : undefined}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            event.stopPropagation()
            onClose()
            return
          }
          trapTabKey(event)
        }}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchCancel}
      >
        <div className="ui-sheet__handle" aria-hidden="true" />
        {title && (
          <h2 id={titleId} className="ui-sheet__title">
            {title}
          </h2>
        )}
        <div className="ui-sheet__body">{children}</div>
      </div>
    </div>
  )
}
