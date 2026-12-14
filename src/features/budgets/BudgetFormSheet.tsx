import { useState } from 'react'
import type { Budget, Category } from '../../shared/db'
import { formatRupiah } from '../../shared/lib/money'
import { monthLabel } from '../../shared/lib/date'
import {
  Alert,
  AmountField,
  BottomSheet,
  Button,
  Chip,
} from '../../shared/ui'
import type { BudgetRepo } from './budgetRepo'
import './budgets.css'

export interface BudgetFormSheetProps {
  open: boolean
  onClose: () => void
  /** Bulan anggaran yang sedang diatur, format YYYY-MM. */
  month: string
  budgetRepo: BudgetRepo
  /** Kategori pengeluaran yang bisa diberi anggaran (yang diarsipkan tidak). */
  categories: Category[]
  /** Anggaran bulan ini, dipakai untuk prefill dan tombol Hapus. */
  budgets: Budget[]
  /** Target awal saat sheet dibuka; null = Total bulanan. */
  initial: Budget | null
  /** Dipanggil setelah simpan/hapus/salin supaya daftar memuat ulang. */
  onChanged: () => void
}

/** Kunci target: null = anggaran total bulan, selain itu id kategori. */
type Target = string | null

function sameTarget(a: Target, b: Target): boolean {
  return a === b
}

/**
 * Form anggaran (FEAT-03.2): chip target Total bulanan / kategori,
 * AmountField batas, Simpan, Hapus (bila target sudah punya anggaran),
 * dan Salin dari bulan lalu yang tidak menimpa anggaran yang sudah ada.
 */
export function BudgetFormSheet({
  open,
  onClose,
  month,
  budgetRepo,
  categories,
  budgets,
  initial,
  onChanged,
}: BudgetFormSheetProps) {
  const [target, setTarget] = useState<Target>(initial?.categoryId ?? null)
  const [amount, setAmount] = useState<number | null>(
    initial?.amountIdr ?? null,
  )
  const [amountError, setAmountError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  function existingFor(next: Target): Budget | null {
    return (
      budgets.find((budget) => sameTarget(budget.categoryId, next)) ?? null
    )
  }

  function selectTarget(next: Target) {
    setTarget(next)
    setMessage(null)
    setError(null)
    setAmountError(null)
    setAmount(existingFor(next)?.amountIdr ?? null)
  }

  async function handleSave() {
    if (busy) return
    setMessage(null)
    setError(null)
    if (amount === null || amount <= 0) {
      setAmountError('Batas anggaran harus lebih dari 0')
      return
    }
    setAmountError(null)
    setBusy(true)
    try {
      await budgetRepo.upsert({ month, categoryId: target, amountIdr: amount })
      onChanged()
      onClose()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause))
    } finally {
      setBusy(false)
    }
  }

  async function handleDelete() {
    if (busy) return
    setMessage(null)
    setError(null)
    setBusy(true)
    try {
      await budgetRepo.remove(month, target)
      onChanged()
      onClose()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause))
    } finally {
      setBusy(false)
    }
  }

  async function handleCopy() {
    if (busy) return
    setMessage(null)
    setError(null)
    setBusy(true)
    try {
      const copied = await budgetRepo.copyFromPreviousMonth(month)
      setMessage(
        copied === 0
          ? 'Tidak ada anggaran baru untuk disalin dari bulan lalu'
          : `${copied} anggaran disalin dari bulan lalu`,
      )
      onChanged()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause))
    } finally {
      setBusy(false)
    }
  }

  const hasExisting = existingFor(target) !== null

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={`Atur anggaran · ${monthLabel(month)}`}
    >
      <div className="bud-form">
        <div className="bud-form__group">
          <span className="bud-form__label">Target anggaran</span>
          <div className="bud-form__chips" role="group" aria-label="Target">
            <Chip on={target === null} onClick={() => selectTarget(null)}>
              Total bulanan
            </Chip>
            {categories.map((category) => (
              <Chip
                key={category.id}
                on={target === category.id}
                onClick={() => selectTarget(category.id)}
              >
                {category.icon ? `${category.icon} ` : ''}
                {category.name}
              </Chip>
            ))}
          </div>
        </div>

        <AmountField
          label="Batas anggaran"
          value={amount}
          error={amountError ?? undefined}
          onValueChange={(value) => {
            setAmount(value)
            if (amountError) setAmountError(null)
          }}
        />

        <div className="bud-form__note-area">
          {hasExisting && (
            <p className="bud-form__note">
              Anggaran target ini sudah ada:{' '}
              {formatRupiah(existingFor(target)!.amountIdr)}
            </p>
          )}
        </div>

        {message && <Alert variant="info">{message}</Alert>}
        {error && <Alert variant="bad">{error}</Alert>}

        <div className="bud-form__actions">
          <Button onClick={() => void handleSave()} disabled={busy}>
            Simpan
          </Button>
          {/* Selalu dirender agar tinggi area aksi tidak berubah saat target
              berganti; tanpa anggaran lama tombol hanya nonaktif. */}
          <Button
            variant="danger"
            onClick={() => void handleDelete()}
            disabled={busy || !hasExisting}
            aria-hidden={hasExisting ? undefined : true}
            tabIndex={hasExisting ? undefined : -1}
            className={hasExisting ? undefined : 'bud-form__action--placeholder'}
          >
            Hapus
          </Button>
          <Button
            variant="secondary"
            onClick={() => void handleCopy()}
            disabled={busy}
          >
            Salin dari bulan lalu
          </Button>
          <Button variant="text" onClick={onClose} disabled={busy}>
            Batal
          </Button>
        </div>
      </div>
    </BottomSheet>
  )
}
