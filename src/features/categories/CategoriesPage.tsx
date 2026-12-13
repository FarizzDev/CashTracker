import { useNavigate } from 'react-router'
import { AppBar, EmptyState } from '../../shared/ui'

/** Placeholder kelola kategori (FEAT-02). */
export function CategoriesPage() {
  const navigate = useNavigate()

  return (
    <>
      <AppBar title="Kelola kategori" onBack={() => void navigate(-1)} />
      <EmptyState icon="🏷️" title="Belum ada kategori">
        Tambah, ubah, dan hapus kategori menyusul di FEAT-02.
      </EmptyState>
    </>
  )
}
