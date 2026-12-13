import type { Category } from '../../shared/db'
import { Badge } from '../../shared/ui'
import './categories.css'

interface CategoryItemProps {
  /** Data kategori yang akan ditampilkan. */
  category: Category
  /** Jika ada, item dirender sebagai tombol yang memanggil ini saat diketuk. */
  onSelect?: (category: Category) => void
}

/**
 * Item daftar kategori: ikon bulat, nama, badge status (CMP-09).
 * Tinggi minimal 56 dp supaya nyaman disentuh.
 */
export function CategoryItem({ category, onSelect }: CategoryItemProps) {
  // Badge prioritas: arsip menang atas bawaan; kustom aktif tanpa badge.
  let badge = null
  if (category.archived) {
    badge = <Badge status="warn">Diarsipkan</Badge>
  } else if (category.isDefault) {
    badge = <Badge status="ok">Bawaan</Badge>
  }

  const content = (
    <>
      <span className="cat-item__icon" aria-hidden="true">
        {category.icon ?? '📂'}
      </span>
      <span className="cat-item__name">{category.name}</span>
      {badge && <span className="cat-item__badge">{badge}</span>}
    </>
  )

  if (onSelect) {
    return (
      <button
        type="button"
        className="cat-item cat-item--button"
        onClick={() => onSelect(category)}
      >
        {content}
      </button>
    )
  }

  return <div className="cat-item">{content}</div>
}
