import { cx } from '../../shared/lib/cx'
import { CATEGORY_ICONS } from './categoryIcons'
import './categories.css'

// Tetap bisa diimpor dari sini (re-export), lihat categoryIcons.ts.
export { CATEGORY_ICONS }

interface IconPickerProps {
  /** Ikon yang sedang terpilih (null = tampil sebagai ikon pertama). */
  value: string | null
  /** Dipanggil saat pengguna memilih ikon. */
  onChange: (icon: string) => void
  className?: string
}

/**
 * Pemilih ikon kategori: grid tombol 48 dp, terpilih bergaya chip on
 * (CMP-08). Ikon adalah data teks biasa, jadi disimpan apa adanya.
 */
export function IconPicker({ value, onChange, className }: IconPickerProps) {
  const selected = value ?? CATEGORY_ICONS[0]

  return (
    <div
      className={cx('icon-picker', className)}
      role="group"
      aria-label="Ikon kategori"
    >
      {CATEGORY_ICONS.map((icon) => {
        const checked = icon === selected
        return (
          <button
            key={icon}
            type="button"
            aria-label={`Ikon ${icon}`}
            aria-pressed={checked}
            className="icon-picker__btn"
            onClick={() => onChange(icon)}
          >
            <span aria-hidden="true">{icon}</span>
          </button>
        )
      })}
    </div>
  )
}
