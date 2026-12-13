import type { HTMLAttributes } from 'react'
import { cx } from '../lib/cx'
import './ui.css'

/** ok = aman (< 80%), warn = hampir habis (80–100%), over = terlewati (> 100%). */
export type BadgeStatus = 'ok' | 'warn' | 'over'

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  status: BadgeStatus
}

const MARK: Record<BadgeStatus, string> = {
  ok: '✓',
  warn: '!',
  over: '✕',
}

export function Badge({ status, className, children, ...rest }: BadgeProps) {
  return (
    <span
      className={cx('ui-badge', `ui-badge--${status}`, className)}
      {...rest}
    >
      <span aria-hidden="true">{MARK[status]}</span>
      {children}
    </span>
  )
}
