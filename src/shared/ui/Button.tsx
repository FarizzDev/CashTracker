import type { ButtonHTMLAttributes } from 'react'
import { cx } from '../lib/cx'
import './ui.css'

export type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'text'

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  /** Lebar penuh (tombol aksi utama di bawah form). */
  block?: boolean
}

export function Button({
  variant = 'primary',
  block = false,
  type = 'button',
  className,
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cx(
        'ui-btn',
        `ui-btn--${variant}`,
        block && 'ui-btn--block',
        className,
      )}
      {...rest}
    />
  )
}
