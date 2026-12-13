import { useId, type InputHTMLAttributes, type Ref } from 'react'
import { cx } from '../lib/cx'
import './ui.css'

export interface FieldProps extends Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'size' | 'prefix'
> {
  label: string
  hint?: string
  /** Pesan error. Bila ada, menggantikan hint dan menandai field tidak valid. */
  error?: string
  /** Teks di depan input, mis. "Rp". Dekoratif (label sudah menjelaskan). */
  startText?: string
  /** Kelas tambahan untuk elemen terluar. */
  wrapperClassName?: string
  ref?: Ref<HTMLInputElement>
}

export function Field({
  label,
  hint,
  error,
  startText,
  wrapperClassName,
  id,
  disabled,
  className,
  ref,
  'aria-describedby': ariaDescribedBy,
  ...rest
}: FieldProps) {
  const autoId = useId()
  const inputId = id ?? autoId
  const messageId = `${inputId}-message`
  const message = error ?? hint
  const describedBy =
    [ariaDescribedBy, message ? messageId : undefined]
      .filter(Boolean)
      .join(' ') || undefined

  return (
    <div
      className={cx(
        'ui-field',
        error && 'ui-field--error',
        disabled && 'ui-field--disabled',
        wrapperClassName,
      )}
    >
      <label className="ui-field__label" htmlFor={inputId}>
        {label}
      </label>
      <div className="ui-field__control">
        {startText && (
          <span className="ui-field__prefix" aria-hidden="true">
            {startText}
          </span>
        )}
        <input
          ref={ref}
          id={inputId}
          className={cx('ui-field__input', className)}
          disabled={disabled}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          {...rest}
        />
      </div>
      {message && (
        <p
          id={messageId}
          className="ui-field__message"
          role={error ? 'alert' : undefined}
        >
          {error && <span aria-hidden="true">⚠️</span>}
          <span>{message}</span>
        </p>
      )}
    </div>
  )
}
