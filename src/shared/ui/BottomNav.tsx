import type { ReactNode } from 'react'
import { NavLink } from 'react-router'
import { cx } from '../lib/cx'
import './ui.css'

export interface BottomNavItem {
  /** Rute tujuan, mis. "/transaksi". */
  to: string
  label: string
  /** Ikon dekoratif; nama tab sudah ada sebagai teks. */
  icon?: ReactNode
}

export interface BottomNavProps {
  items: BottomNavItem[]
  /** Label aksesibilitas untuk landmark navigasi. */
  label?: string
  className?: string
}

/**
 * Navigasi tab bawah. Tab aktif ditandai warna primary, bobot label lebih
 * tebal, dan `aria-current="page"` (dari NavLink).
 */
export function BottomNav({
  items,
  label = 'Navigasi utama',
  className,
}: BottomNavProps) {
  return (
    <nav className={cx('ui-bottomnav', className)} aria-label={label}>
      {items.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.to === '/'}
          className={({ isActive }) =>
            cx('ui-bottomnav__item', isActive && 'ui-bottomnav__item--active')
          }
        >
          {item.icon && (
            <span className="ui-bottomnav__icon" aria-hidden="true">
              {item.icon}
            </span>
          )}
          <span className="ui-bottomnav__label">{item.label}</span>
        </NavLink>
      ))}
    </nav>
  )
}
