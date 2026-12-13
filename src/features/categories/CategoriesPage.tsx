import { useCallback, useMemo, useState } from 'react'
import { useNavigate } from 'react-router'
import { getAppDb } from '../../shared/db'
import type { Category, CategoryType } from '../../shared/db'
import { useAsyncData } from '../../shared/lib/useAsyncData'
import {
  Alert,
  AppBar,
  Button,
  Chip,
  EmptyState,
  Segmented,
  type SegmentedOption,
} from '../../shared/ui'
import { createCategoryRepo, type CategoryRepo } from './categoryRepo'
import { CategoryFormSheet } from './CategoryFormSheet'
import { CategoryItem } from './CategoryItem'
import './categories.css'

export interface CategoriesPageDeps {
  categoryRepo: CategoryRepo
}

export interface CategoriesPageProps {
  /** Repo alternatif (test); default dibuat dari koneksi DB aplikasi. */
  deps?: CategoriesPageDeps
}

const TYPE_OPTIONS: readonly [
  SegmentedOption<CategoryType>,
  SegmentedOption<CategoryType>,
] = [
  { value: 'keluar', label: 'Keluar' },
  { value: 'masuk', label: 'Masuk' },
]

/** Sheet yang sedang terbuka: target ubah, atau null untuk mode tambah. */
interface SheetState {
  open: boolean
  initial: Category | null
  /** Naik tiap buka supaya state form di-reset meski targetnya sama. */
  key: number
}

async function defaultDeps(): Promise<CategoriesPageDeps> {
  return { categoryRepo: createCategoryRepo(await getAppDb()) }
}

/** Kelola kategori: daftar per tipe, filter arsip, tambah/ubah lewat sheet. */
export function CategoriesPage({ deps }: CategoriesPageProps = {}) {
  const navigate = useNavigate()
  const [type, setType] = useState<CategoryType>('keluar')
  const [showArchived, setShowArchived] = useState(false)
  const [sheet, setSheet] = useState<SheetState | null>(null)
  // Repo yang sama dipakai daftar dan sheet; terisi begitu muat pertama jalan.
  const [repo, setRepo] = useState<CategoryRepo | null>(
    deps?.categoryRepo ?? null,
  )

  const load = useCallback(async () => {
    const resolved = deps ?? (await defaultDeps())
    setRepo(resolved.categoryRepo)
    // Satu query untuk semua tipe dan arsip; penyaringan dilakukan di klien.
    return resolved.categoryRepo.list({ includeArchived: true })
  }, [deps])

  const { data, error, loading, reload } = useAsyncData(load)

  const visible = useMemo(() => {
    const all = data ?? []
    return all.filter(
      (category) =>
        category.type === type && (showArchived || !category.archived),
    )
  }, [data, type, showArchived])

  function openCreate() {
    setSheet((prev) => ({
      open: true,
      initial: null,
      key: (prev?.key ?? 0) + 1,
    }))
  }

  function openEdit(category: Category) {
    setSheet((prev) => ({
      open: true,
      initial: category,
      key: (prev?.key ?? 0) + 1,
    }))
  }

  function closeSheet() {
    setSheet((prev) => (prev ? { ...prev, open: false } : prev))
  }

  function handleSaved(saved: Category) {
    // Hasil simpan bisa beda tipe dari segmen aktif: ikuti tipenya supaya
    // pengguna langsung melihat perubahannya.
    if (saved.type !== type) setType(saved.type)
    reload()
  }

  return (
    <>
      <AppBar title="Kelola kategori" onBack={() => void navigate(-1)} />
      <Segmented<CategoryType>
        label="Tipe kategori"
        options={TYPE_OPTIONS}
        value={type}
        onChange={setType}
      />
      <div className="cat-list__filter">
        <Chip on={showArchived} onClick={() => setShowArchived(!showArchived)}>
          Tampilkan arsip
        </Chip>
      </div>

      {error ? (
        <>
          <Alert variant="bad">Gagal memuat data.</Alert>
          <Button variant="secondary" block onClick={reload}>
            Coba lagi
          </Button>
        </>
      ) : loading && data === null ? (
        <p className="cat-list__loading" aria-busy="true">
          Memuat…
        </p>
      ) : visible.length === 0 ? (
        <EmptyState icon="🏷️" title="Belum ada kategori">
          {showArchived
            ? 'Belum ada kategori untuk tipe ini.'
            : 'Tambah kategori baru atau tampilkan yang diarsipkan.'}
        </EmptyState>
      ) : (
        <ul className="cat-list" aria-busy={loading || undefined}>
          {visible.map((category) => (
            <li key={category.id}>
              <CategoryItem category={category} onSelect={openEdit} />
            </li>
          ))}
        </ul>
      )}

      <Button
        variant="secondary"
        block
        onClick={openCreate}
        disabled={repo === null}
      >
        + Tambah kategori
      </Button>

      {sheet?.open && repo && (
        <CategoryFormSheet
          key={sheet.key}
          open={sheet.open}
          onClose={closeSheet}
          categoryRepo={repo}
          initial={sheet.initial}
          defaultType={type}
          onSaved={handleSaved}
        />
      )}
    </>
  )
}
