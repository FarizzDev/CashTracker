import type { HTMLAttributes } from 'react'
import { cx } from '../lib/cx'
import './ui.css'

export type AlertVariant = 'info' | 'bad'

export interface AlertProps extends HTMLAttributes<HTMLDivElement> {
  variant?: AlertVariant
}

const ICON: Record<AlertVariant, string> = {
  info: 'ℹ️',
  bad: '⚠️',
}

export function Alert({
  variant = 'info',
  className,
  children,
  ...rest
}: AlertProps) {
  return (
    <div
      role={variant === 'bad' ? 'alert' : 'note'}
      className={cx('ui-alert', `ui-alert--${variant}`, className)}
      {...rest}
    >
      <span aria-hidden="true">{ICON[variant]}</span>
      <div className="ui-alert__body">{children}</div>
    </div>
  )
}
