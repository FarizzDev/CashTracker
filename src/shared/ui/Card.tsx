import type { HTMLAttributes } from 'react'
import { cx } from '../lib/cx'
import './ui.css'

export interface CardProps extends HTMLAttributes<HTMLElement> {
  as?: 'div' | 'section' | 'article' | 'li'
}

export function Card({ as: Tag = 'div', className, ...rest }: CardProps) {
  return <Tag className={cx('ui-card', className)} {...rest} />
}
