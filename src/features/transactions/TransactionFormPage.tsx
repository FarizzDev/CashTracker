import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { getAppDb } from '../../shared/db'
import type { Category, CategoryType, Transaction } from '../../shared/db'
import { today } from '../../shared/lib/date'
import {
  Alert,
  AmountField,
  AppBar,
  BottomSheet,
  Button,
  Chip,
  ConfirmDialog,
  DatePicker,
  EmptyState,
  Field,
  Segmented,
  useToast,
  type SegmentedOption,
} from '../../shared/ui'
import {
  createCategoryRepo,
  type CategoryRepo,
} from '../categories/categoryRepo'
import { createTransactionRepo, type TransactionRepo } from './transactionRepo'
import type { BudgetRepo } from '../budgets/budgetRepo'
import { createBudgetRepo } from '../budgets/budgetRepo'
import type { BudgetQueries } from '../budgets/budgetStatus'
import { createBudgetQueries } from '../budgets/budgetStatus'
import {
  detectThresholdCrossing,
  loadOverBudgetItems,
  thresholdToast,
} from '../budgets/useBudgetAlerts'
import { notifyTransactionsChanged } from './transactionEvents'
import './transactions.css'

const TYPE_OPTIONS: readonly [
  SegmentedOption<CategoryType>,
  SegmentedOption<CategoryType>,
] = [
  { value: 'keluar', label: 'Pengeluaran' },
  { value: 'masuk', label: 'Pemasukan' },
]

export interface TransactionFormDeps {
  transactionRepo: TransactionRepo
  categoryRepo: CategoryRepo
  /** Opsional di test lama; default selalu diisi dari database. */
  budgetRepo?: BudgetRepo
  budgetQueries?: BudgetQueries
}

export interface TransactionFormPageProps {
  /** Repo palsu untuk test; default dibangun dari database aplikasi. */
  deps?: TransactionFormDeps
}

async function defaultDeps(): Promise<TransactionFormDeps> {
  const db = await getAppDb()
  return {
    transactionRepo: createTransactionRepo(db),
    categoryRepo: createCategoryRepo(db),
    budgetRepo: createBudgetRepo(db),
    budgetQueries: createBudgetQueries(db),
  }
}

function categoryLabel(category: Category): string {
  return `${category.icon ? `${category.icon} ` : ''}${category.name}`
}

/** Id kategori unik dengan yang terbaru dipakai lebih dulu. */
function orderByRecent(categories: Category[], recentIds: string[]): Category[] {
  const byId = new Map(categories.map((category) => [category.id, category]))
  const ordered: Category[] = []
  const seen = new Set<string>()
  for (const id of recentIds) {
    const category = byId.get(id)
    if (category && !seen.has(id)) {
      ordered.push(category)
      seen.add(id)
    }
  }
  for (const category of categories) {
    if (!seen.has(category.id)) ordered.push(category)
  }
  return ordered
}

/**
 * Form Transaksi (FEAT-01.3): tambah atau ubah satu transaksi.
 * Mode ubah dibuka dengan ?id=<uuid> dan menampilkan aksi hapus.
 */
export function TransactionFormPage({ deps }: TransactionFormPageProps) {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const editId = searchParams.get('id')
  const isEdit = editId !== null
  const { showToast } = useToast()

  const [repos, setRepos] = useState<TransactionFormDeps | null>(deps ?? null)
  useEffect(() => {
    if (deps) return
    let cancelled = false
    void defaultDeps().then((loaded) => {
      if (!cancelled) setRepos(loaded)
    })
    return () => {
      cancelled = true
    }
  }, [deps])
  const transactionRepo = repos?.transactionRepo
  const categoryRepo = repos?.categoryRepo

  // Nilai form
  const [type, setType] = useState<CategoryType>('keluar')
  const [amount, setAmount] = useState<number | null>(null)
  const [date, setDate] = useState(() => today())
  const [categoryId, setCategoryId] = useState<string | null>(null)
  const [note, setNote] = useState('')

  // Status
  const [amountError, setAmountError] = useState<string | null>(null)
  const [categoryError, setCategoryError] = useState<string | null>(null)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [sheetOpen, setSheetOpen] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)

  // Data pendukung
  const [categories, setCategories] = useState<Category[]>([])
  const [recentIds, setRecentIds] = useState<string[]>([])
  const [existing, setExisting] = useState<Transaction | null>(null)
  const [editLoading, setEditLoading] = useState(isEdit)
  const [editMissing, setEditMissing] = useState(false)
  // Transaksi yang dihapus, disimpan untuk aksi BATALKAN (undo).
  const deletedRef = useRef<Transaction | null>(null)

  useEffect(() => {
    if (!categoryRepo) return
    let cancelled = false
    void categoryRepo
      .list({ includeArchived: true })
      .then((all) => {
        if (!cancelled) setCategories(all)
      })
      .catch(() => {
        // Daftar kosong: chip Semua tetap bisa dibuka, isi sheet kosong.
      })
    return () => {
      cancelled = true
    }
  }, [categoryRepo])

  // Kategori terakhir dipakai tampil lebih dulu. Gagal memuat tidak fatal.
  useEffect(() => {
    if (!transactionRepo) return
    let cancelled = false
    void transactionRepo
      .latest(20)
      .then((latest) => {
        if (cancelled) return
        const ids: string[] = []
        for (const tx of latest) {
          if (tx.categoryId && !ids.includes(tx.categoryId)) {
            ids.push(tx.categoryId)
          }
        }
        setRecentIds(ids)
      })
      .catch(() => {
        // Urutan "terbaru" hanya optimisasi; abaikan bila gagal.
      })
    return () => {
      cancelled = true
    }
  }, [transactionRepo])

  // Mode ubah: muat transaksi lama dan isi form.
  useEffect(() => {
    if (!isEdit || !editId || !transactionRepo) return
    let cancelled = false
    void transactionRepo.getById(editId).then(
      (tx) => {
        if (cancelled) return
        if (!tx) {
          setEditMissing(true)
          setEditLoading(false)
          return
        }
        setExisting(tx)
        setType(tx.type)
        setAmount(tx.amountIdr)
        setDate(tx.date)
        setCategoryId(tx.categoryId)
        setNote(tx.note ?? '')
        setEditLoading(false)
      },
      () => {
        if (cancelled) return
        setEditMissing(true)
        setEditLoading(false)
      },
    )
    return () => {
      cancelled = true
    }
  }, [isEdit, editId, transactionRepo])

  const typeCategories = useMemo(
    () =>
      categories.filter(
        (category) => category.type === type && !category.archived,
      ),
    [categories, type],
  )

  const categoriesById = useMemo(
    () => new Map(categories.map((category) => [category.id, category])),
    [categories],
  )

  // Baris chip: urutan dibekukan selama form terbuka. Urutan dihitung dari
  // data yang termuat (kategori + yang terbaru dipakai) dan TIDAK bergantung
  // pada pilihan, supaya chip tidak meloncat ke depan saat dipilih.
  const orderedCategories = useMemo(
    () => orderByRecent(typeCategories, recentIds),
    [recentIds, typeCategories],
  )

  // Kategori terpilih yang tidak ada di daftar (mis. sudah diarsipkan) tetap
  // tampil di ujung, tanpa menggeser chip lain.
  const chipCategories = useMemo(() => {
    const selected = categoryId ? categoriesById.get(categoryId) : undefined
    if (!selected || orderedCategories.some((c) => c.id === selected.id)) {
      return orderedCategories
    }
    return [...orderedCategories, selected]
  }, [categoriesById, categoryId, orderedCategories])

  // Isi sheet: kategori tipe aktif, terbaru dipakai lebih dulu.
  const sheetCategories = useMemo(
    () => orderByRecent(typeCategories, recentIds),
    [recentIds, typeCategories],
  )

  const selectedCategory = categoryId
    ? (categoriesById.get(categoryId) ?? null)
    : null

  const goBack = () => void navigate(-1)

  const selectCategory = (id: string) => {
    setCategoryId(id)
    setCategoryError(null)
    setSheetOpen(false)
  }

  const toggleCategory = (id: string) => {
    if (categoryId === id) setCategoryId(null)
    else selectCategory(id)
  }

  const changeType = (next: CategoryType) => {
    setType(next)
    setCategoryId(null)
    setCategoryError(null)
  }

  async function handleSave(event?: FormEvent) {
    event?.preventDefault()
    if (!transactionRepo || saving) return
    setSaveError(null)

    let invalid = false
    if (amount === null || amount <= 0) {
      setAmountError('Nominal harus lebih dari 0.')
      invalid = true
    }
    if (categoryId === null) {
      setCategoryError('Pilih kategori dulu.')
      invalid = true
    }
    if (date === '') {
      setSaveError('Tanggal wajib diisi.')
      invalid = true
    }
    if (invalid) return

    setSaving(true)
    try {
      const input = {
        type,
        amountIdr: amount as number,
        date,
        categoryId,
        note: note.trim() === '' ? null : note.trim(),
      }
      // Status anggaran sebelum simpan, untuk toast ambang yang BARU
      // terlewati (FEAT-03-T06). Gagal memuat tidak menggagalkan simpan.
      const budgetRepo = repos?.budgetRepo
      const budgetQueries = repos?.budgetQueries
      const month = date.slice(0, 7)
      const exceededBefore =
        type === 'keluar' && budgetRepo && budgetQueries
          ? await loadOverBudgetItems(budgetRepo, budgetQueries, month).catch(
              () => null,
            )
          : null
      if (existing) await transactionRepo.update(existing.id, input)
      else await transactionRepo.create(input)
      notifyTransactionsChanged()
      const exceededAfter =
        exceededBefore && budgetRepo && budgetQueries
          ? await loadOverBudgetItems(budgetRepo, budgetQueries, month).catch(
              () => null,
            )
          : null
      const payload =
        exceededBefore && exceededAfter
          ? thresholdToast(
              detectThresholdCrossing(exceededBefore, exceededAfter),
            )
          : null
      if (payload) {
        showToast({
          message: payload.message,
          actionLabel: payload.actionLabel,
          onAction: () => void navigate('/anggaran'),
        })
      } else {
        showToast({ message: 'Transaksi disimpan' })
      }
      goBack()
    } catch (cause) {
      setSaveError(cause instanceof Error ? cause.message : String(cause))
    } finally {
      setSaving(false)
    }
  }

  async function undoDelete() {
    const tx = deletedRef.current
    if (!tx || !transactionRepo) return
    try {
      await transactionRepo.restore(tx)
      notifyTransactionsChanged()
      showToast({ message: 'Transaksi dipulihkan' })
    } catch {
      showToast({ message: 'Gagal memulihkan transaksi' })
    }
  }

  async function handleDelete() {
    if (!transactionRepo || !existing || saving) return
    setConfirmDelete(false)
    setSaveError(null)
    setSaving(true)
    try {
      deletedRef.current = existing
      await transactionRepo.remove(existing.id)
      notifyTransactionsChanged()
      showToast({
        message: 'Transaksi dihapus',
        actionLabel: 'BATALKAN',
        onAction: () => {
          void undoDelete()
        },
      })
      goBack()
    } catch (cause) {
      setSaveError(cause instanceof Error ? cause.message : String(cause))
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <AppBar
        title={isEdit ? 'Ubah transaksi' : 'Catat transaksi'}
        onBack={goBack}
        action={
          isEdit ? (
            <button
              type="button"
              className="ui-appbar__back"
              aria-label="Hapus transaksi"
              disabled={!existing || saving}
              onClick={() => setConfirmDelete(true)}
            >
              <TrashIcon />
            </button>
          ) : undefined
        }
      />

      {editLoading ? (
        <p className="tx-form__loading" aria-busy="true">
          Memuat…
        </p>
      ) : editMissing ? (
        <EmptyState
          icon="🔍"
          title="Transaksi tidak ditemukan"
          action={
            <Button variant="secondary" onClick={goBack}>
              Kembali
            </Button>
          }
        />
      ) : (
        <form className="tx-form" onSubmit={(event) => void handleSave(event)}>
          <section className="tx-form__section">
            <Segmented<CategoryType>
              label="Tipe transaksi"
              options={TYPE_OPTIONS}
              value={type}
              onChange={changeType}
            />
          </section>

          <section className="tx-form__section">
            <AmountField
              label="Nominal (Rp)"
              value={amount}
              autoFocus
              error={amountError ?? undefined}
              onValueChange={(value) => {
                setAmount(value)
                if (amountError) setAmountError(null)
              }}
            />
          </section>

          <section
            className="tx-form__section"
            role="group"
            aria-labelledby="tx-form-category-label"
          >
            <span id="tx-form-category-label" className="tx-form__label">
              Kategori
            </span>
            <div className="tx-form__chips">
              <Chip onClick={() => setSheetOpen(true)}>Semua</Chip>
              {chipCategories.map((category) => (
                <Chip
                  key={category.id}
                  on={category.id === categoryId}
                  onClick={() => toggleCategory(category.id)}
                >
                  {categoryLabel(category)}
                </Chip>
              ))}
            </div>
            {categoryError && (
              <p className="tx-form__error" role="alert">
                <span aria-hidden="true">⚠️</span> {categoryError}
              </p>
            )}
          </section>

          <section className="tx-form__section">
            <DatePicker
              label="Tanggal"
              value={date}
              onChange={(event) => setDate(event.target.value)}
            />
          </section>

          <section className="tx-form__section">
            <Field
              label="Catatan"
              placeholder="Opsional"
              value={note}
              onChange={(event) => setNote(event.target.value)}
            />
          </section>

          {saveError && <Alert variant="bad">{saveError}</Alert>}

          <div className="tx-form__actions">
            <Button type="submit" block disabled={saving}>
              {saving ? 'Menyimpan…' : 'Simpan'}
            </Button>
          </div>
        </form>
      )}

      <BottomSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title="Pilih kategori"
      >
        {sheetCategories.length === 0 ? (
          <p className="tx-form__empty">
            Belum ada kategori untuk tipe ini. Tambah dulu di Pengaturan.
          </p>
        ) : (
          <>
            {selectedCategory && (
              <p className="tx-form__sheet-note">
                Terpilih: {categoryLabel(selectedCategory)}
              </p>
            )}
            <div className="tx-form__chips">
              {sheetCategories.map((category) => (
                <Chip
                  key={category.id}
                  on={category.id === categoryId}
                  onClick={() => selectCategory(category.id)}
                >
                  {categoryLabel(category)}
                </Chip>
              ))}
            </div>
          </>
        )}
      </BottomSheet>

      <ConfirmDialog
        open={confirmDelete}
        title="Hapus transaksi?"
        confirmLabel="Hapus"
        danger
        onConfirm={() => void handleDelete()}
        onCancel={() => setConfirmDelete(false)}
      >
        Transaksi bisa dipulihkan lewat BATALKAN sesudah dihapus.
      </ConfirmDialog>
    </>
  )
}

function TrashIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M4 6h16M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M6 6l1 14a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-14M10 11v6M14 11v6"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}
