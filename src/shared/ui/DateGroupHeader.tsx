import type { HTMLAttributes } from 'react'
import { cx } from '../lib/cx'
import './ui.css'

export type DateGroupHeaderProps = HTMLAttributes<HTMLHeadingElement>

/** Judul grup tanggal pada daftar transaksi (caption huruf besar). */
export function DateGroupHeader({
  className,
  ...rest
}: DateGroupHeaderProps) {
  return <h3 className={cx('ui-date-group', className)} {...rest} />
}
