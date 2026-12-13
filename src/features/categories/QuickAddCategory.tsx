import { useState } from 'react'
import type { Category, CategoryType } from '../../shared/db'
import { Alert, BottomSheet, Button, Chip, Field } from '../../shared/ui'
import type { CategoryRepo } from './categoryRepo'
import { CATEGORY_ICONS, IconPicker } from './IconPicker'
import './categories.css'

export interface QuickAddCategorySheetProps {
  open: boolean
  onClose: () => void
  categoryRepo: CategoryRepo
  /** Tipe kategori baru mengikuti tipe transaksi yang sedang diisi. */
  type: CategoryType
  /** Dipanggil dengan kategori baru; pemanggil sebaiknya langsung memilihnya. */
  onCreated: (category: Category) => void
}

/**
 * Sheet singkat tambah kategori dari form transaksi (FEAT-02.3):
 * hanya nama dan ikon, tipe mengikuti pemanggil. Kategori baru langsung
 * dikembalikan lewat onCreated supaya form bisa memilihnya otomatis.
 */
export function QuickAddCategorySheet({
  open,
  onClose,
  categoryRepo,
  type,
  onCreated,
}: QuickAddCategorySheetProps) {
  const [name, setName] = useState('')
  const [icon, setIcon] = useState<string>(CATEGORY_ICONS[0])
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
      const created = await categoryRepo.create({ type, name: trimmed, icon })
      onCreated(created)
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

  return (
    <BottomSheet open={open} onClose={onClose} title="Kategori baru">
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

        <div className="cat-form__group">
          <span className="cat-form__label">Ikon</span>
          <IconPicker value={icon} onChange={setIcon} />
        </div>

        {saveError && <Alert variant="bad">{saveError}</Alert>}

        <div className="cat-form__actions">
          <Button onClick={() => void handleSave()} disabled={saving}>
            Simpan
          </Button>
          <Button variant="text" onClick={onClose} disabled={saving}>
            Batal
          </Button>
        </div>
      </div>
    </BottomSheet>
  )
}

export interface QuickAddCategoryProps {
  categoryRepo: CategoryRepo
  /** Tipe kategori baru; biasanya tipe transaksi yang sedang diisi. */
  type: CategoryType
  /** Kategori baru, langsung untuk dipilih di form pemanggil. */
  onCreated: (category: Category) => void
  disabled?: boolean
}

/**
 * Chip "+ Baru" beserta sheet tambah cepatnya. Reusable: form transaksi
 * tinggal menaruh komponen ini di baris chip kategori.
 */
export function QuickAddCategory({
  categoryRepo,
  type,
  onCreated,
  disabled,
}: QuickAddCategoryProps) {
  const [open, setOpen] = useState(false)

  return (
    <>
      <Chip onClick={() => setOpen(true)} disabled={disabled}>
        + Baru
      </Chip>
      {open && (
        <QuickAddCategorySheet
          open
          onClose={() => setOpen(false)}
          categoryRepo={categoryRepo}
          type={type}
          onCreated={onCreated}
        />
      )}
    </>
  )
}
