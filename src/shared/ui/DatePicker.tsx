import { cx } from '../lib/cx'
import { Field, type FieldProps } from './Field'
import './ui.css'

export type DatePickerProps = Omit<FieldProps, 'type' | 'startText' | 'inputMode'>

/** Input tanggal native; nilainya selalu YYYY-MM-DD. */
export function DatePicker({
  wrapperClassName,
  className,
  ...rest
}: DatePickerProps) {
  return (
    <Field
      {...rest}
      type="date"
      className={cx('ui-date-input', className)}
      wrapperClassName={cx('ui-field--date', wrapperClassName)}
    />
  )
}
