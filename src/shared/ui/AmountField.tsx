import { useLayoutEffect, useRef, type ChangeEvent } from 'react'
import { cx } from '../lib/cx'
import { formatThousands, parseRupiah } from '../lib/money'
import { Field, type FieldProps } from './Field'

export interface AmountFieldProps extends Omit<
  FieldProps,
  'value' | 'defaultValue' | 'onChange' | 'type' | 'inputMode' | 'startText'
> {
  /** Integer rupiah, atau null bila kosong. */
  value: number | null
  onValueChange: (value: number | null) => void
}

/** Posisi kursor di teks terformat setelah `digits` digit. */
function caretAfterDigits(formatted: string, digits: number): number {
  if (digits <= 0) return 0
  let seen = 0
  for (let i = 0; i < formatted.length; i++) {
    if (/\d/.test(formatted[i])) seen++
    if (seen === digits) return i + 1
  }
  return formatted.length
}

export function AmountField({
  value,
  onValueChange,
  wrapperClassName,
  ref,
  ...rest
}: AmountFieldProps) {
  const innerRef = useRef<HTMLInputElement | null>(null)
  const digitsBeforeCaret = useRef<number | null>(null)
  const display = value === null ? '' : formatThousands(value)

  // Jaga posisi kursor: format ulang mengubah panjang teks (titik ribuan).
  useLayoutEffect(() => {
    const el = innerRef.current
    const digits = digitsBeforeCaret.current
    digitsBeforeCaret.current = null
    if (!el || digits === null || document.activeElement !== el) return
    const pos = caretAfterDigits(el.value, digits)
    el.setSelectionRange(pos, pos)
  })

  function handleChange(e: ChangeEvent<HTMLInputElement>) {
    const raw = e.target.value
    const caret = e.target.selectionStart ?? raw.length
    digitsBeforeCaret.current = raw.slice(0, caret).replace(/\D/g, '').length
    onValueChange(parseRupiah(raw))
  }

  function setRefs(node: HTMLInputElement | null) {
    innerRef.current = node
    if (typeof ref === 'function') ref(node)
    else if (ref) ref.current = node
  }

  return (
    <Field
      {...rest}
      ref={setRefs}
      type="text"
      inputMode="numeric"
      autoComplete="off"
      startText="Rp"
      placeholder={rest.placeholder ?? '0'}
      value={display}
      onChange={handleChange}
      wrapperClassName={cx('ui-field--amount', wrapperClassName)}
    />
  )
}
