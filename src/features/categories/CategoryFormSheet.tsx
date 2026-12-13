import { useState } from 'react'
import type { Category, CategoryType } from '../../shared/db'
import {
  Alert,
  BottomSheet,
  Button,
  Field,
  Segmented,
  type SegmentedOption,
} from '../../shared/ui'
import type { CategoryRepo } from './categoryRepo'
import { CATEGORY_ICONS, IconPicker } from './IconPicker'
import './categories.css'

export interface CategoryFormSheetProps {
  open: boolean
  onClose: () => void
  categoryRepo: CategoryRepo
  /** null = mode tambah; selain itu mode ubah. */
  initial: Category | null
  /** Tipe awal di mode tambah (mode ubah tidak bisa ganti tipe). */
  defaultType: CategoryType
  onSaved: (category: Category) => void
}

const TYPE_OPTIONS: readonly [
  SegmentedOption<CategoryType>,
  SegmentedOption<CategoryType>,
] = [
  { value: 'keluar', label: 'Keluar' },
  { value: 'masuk', label: 'Masuk' },
]

/**
 * Sheet tambah/ubah kategori (FEAT-02.2).
 * Parent memberi `key` per target supaya state form di-reset tiap dibuka;
 * sebagai pengaman, nilai awal tetap diturunkan dari props saat pertama render.
 */
export function CategoryFormSheet({
  open,
  onClose,
  categoryRepo,
  initial,
  defaultType,
  onSaved,
}: CategoryFormSheetProps) {
  const isEdit = initial !== null
  const [name, setName] = useState(initial?.name ?? '')
  const [type, setType] = useState<CategoryType>(initial?.type ?? defaultType)
  const [icon, setIcon] = useState<string>(initial?.icon ?? CATEGORY_ICONS[0])
  const [nameError, setNameError] = useState<string | null>(null)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  async function handleSave() {
    if (saving) return
    setSaveError(null)

    const trimmed = name.trim()
    if (trimmed === '') {
      setNameError('Nama kategori tidak boleh kosong')
      return
    }
    setNameError(null)
    setSaving(true)
    try {
      const saved = isEdit
        ? await categoryRepo.update(initial.id, { name: trimmed, icon })
        : await categoryRepo.create({ type, name: trimmed, icon })
      onSaved(saved)
      onClose()
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : String(cause)
      if (message.includes('sudah dipakai')) {
        setNameError('Nama kategori sudah dipakai untuk tipe ini')
      } else {
        setSaveError(message)
      }
    } finally {
      setSaving(false)
    }
  }

  async function handleArchiveToggle() {
    if (!initial || saving) return
    setSaving(true)
    setSaveError(null)
    try {
      const saved = initial.archived
        ? await categoryRepo.unarchive(initial.id)
        : await categoryRepo.archive(initial.id)
      onSaved(saved)
      onClose()
    } catch (cause) {
      setSaveError(cause instanceof Error ? cause.message : String(cause))
    } finally {
      setSaving(false)
    }
  }

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={isEdit ? 'Ubah kategori' : 'Tambah kategori'}
    >
      <div className="cat-form">
        <Field
          label="Nama kategori"
          value={name}
          error={nameError ?? undefined}
          onChange={(e) => {
            setName(e.target.value)
            if (nameError) setNameError(null)
          }}
        />

        {!isEdit && (
          <div className="cat-form__group">
            <span className="cat-form__label">Tipe kategori</span>
            <Segmented<CategoryType>
              label="Tipe kategori"
              options={TYPE_OPTIONS}
              value={type}
              onChange={setType}
            />
          </div>
        )}

        <div className="cat-form__group">
          <span className="cat-form__label">Ikon</span>
          <IconPicker value={icon} onChange={setIcon} />
        </div>

        {saveError && <Alert variant="bad">{saveError}</Alert>}

        <div className="cat-form__actions">
          <Button onClick={() => void handleSave()} disabled={saving}>
            Simpan
          </Button>
          {isEdit && (
            <Button
              variant="secondary"
              onClick={() => void handleArchiveToggle()}
              disabled={saving}
            >
              {initial.archived ? 'Aktifkan lagi' : 'Arsipkan'}
            </Button>
          )}
          <Button variant="text" onClick={onClose} disabled={saving}>
            Batal
          </Button>
        </div>
      </div>
    </BottomSheet>
  )
}
