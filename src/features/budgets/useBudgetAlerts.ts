import { useCallback } from 'react'
import type { Budget } from '../../shared/db'
import { useAsyncData } from '../../shared/lib/useAsyncData'
import { useToast } from '../../shared/ui'
import type { BudgetRepo } from './budgetRepo'
import {
  budgetStatus,
  type BudgetQueries,
  type CategorySpending,
} from './budgetStatus'

/** Satu anggaran yang statusnya terlewati. */
export interface BudgetAlertItem {
  /** null = anggaran total bulan. */
  categoryId: string | null
  limit: number
  spent: number
  /** Selisih lebih bayar, selalu positif (spent - limit). */
  over: number
}

/** Data mentah yang dibutuhkan untuk menghitung peringatan. */
export interface BudgetAlertsData {
  budgets: Budget[]
  spending: CategorySpending[]
  totalExpense: number
}

/**
 * Anggaran terlewati dari data anggaran + pengeluaran satu bulan.
 * Fungsi murni supaya bisa dites tanpa database.
 */
export function overBudgetItems(data: BudgetAlertsData): BudgetAlertItem[] {
  const spentOf = (categoryId: string | null): number =>
    categoryId === null
      ? data.totalExpense
      : (data.spending.find((s) => s.categoryId === categoryId)?.amountIdr ?? 0)

  return data.budgets
    .map((budget) => {
      const spent = spentOf(budget.categoryId)
      return {
        categoryId: budget.categoryId,
        limit: budget.amountIdr,
        spent,
        over: Math.max(0, spent - budget.amountIdr),
      }
    })
    .filter(
      (item) => budgetStatus(item.spent, item.limit).status === 'terlewati',
    )
}

/** Muat anggaran terlewati satu bulan langsung dari repo + query pengeluaran. */
export async function loadOverBudgetItems(
  budgetRepo: BudgetRepo,
  budgetQueries: BudgetQueries,
  month: string,
): Promise<BudgetAlertItem[]> {
  const [budgets, spending, totalExpense] = await Promise.all([
    budgetRepo.listByMonth(month),
    budgetQueries.spentByCategory(month),
    budgetQueries.totalExpense(month),
  ])
  return overBudgetItems({ budgets, spending, totalExpense })
}

export interface BudgetAlertsOptions {
  /** Format YYYY-MM. */
  month: string
  /** Loader bulan itu; pemanggil membungkus repo + query DB-nya. */
  load: (month: string) => Promise<BudgetAlertsData>
}

export interface BudgetAlerts {
  /** Anggaran yang sudah terlewati; kosong berarti Alert tidak tampil. */
  exceeded: BudgetAlertItem[]
  /** True bila setidaknya satu anggaran terlewati. */
  hasExceeded: boolean
  loading: boolean
  error: Error | null
  reload: () => void
}

/**
 * Hook peringatan anggaran untuk satu bulan (FEAT-03.3).
 * Beranda hanya merender Alert `bad` saat `hasExceeded`; alert otomatis
 * hilang saat anggaran dinaikkan atau transaksi dihapus lalu dimuat ulang.
 */
export function useBudgetAlerts({
  month,
  load,
}: BudgetAlertsOptions): BudgetAlerts {
  const fetchMonth = useCallback(() => load(month), [load, month])
  const { data, error, loading, reload } = useAsyncData(fetchMonth)
  const exceeded = data ? overBudgetItems(data) : []

  return {
    exceeded,
    hasExceeded: exceeded.length > 0,
    loading,
    error,
    reload,
  }
}

/** Status anggaran sebelum dan sesudah satu transaksi disimpan. */
export interface ThresholdCrossing {
  /** Anggaran yang statusnya BARU menjadi terlewati karena transaksi ini. */
  crossed: BudgetAlertItem[]
}

/**
 * Deteksi ambang yang baru terlewati oleh satu transaksi pengeluaran.
 * Anggaran yang sudah terlewati sebelumnya tidak memicu peringatan ulang.
 */
export function detectThresholdCrossing(
  before: BudgetAlertItem[],
  after: BudgetAlertItem[],
): ThresholdCrossing {
  const wasExceeded = new Set(
    before.map((item) => item.categoryId ?? '__total__'),
  )
  const crossed = after.filter(
    (item) => !wasExceeded.has(item.categoryId ?? '__total__'),
  )
  return { crossed }
}

export interface ThresholdToast {
  message: string
  actionLabel: string
}

/** Payload Toast saat ambang baru terlewati; null bila tidak ada. */
export function thresholdToast(
  crossing: ThresholdCrossing,
): ThresholdToast | null {
  if (crossing.crossed.length === 0) return null
  const first = crossing.crossed[0]!
  const label = first.categoryId === null ? 'Total bulanan' : 'Kategori'
  const more =
    crossing.crossed.length > 1 ? ` (+${crossing.crossed.length - 1})` : ''
  return {
    message: `Anggaran terlewati: ${label}${more}`,
    actionLabel: 'LIHAT',
  }
}

/**
 * Pemicu Toast ambang anggaran (FEAT-03.3) untuk dipakai di alur simpan
 * transaksi: beri status sebelum dan sesudah simpan, toast hanya muncul bila
 * ada anggaran yang BARU terlewati. Aksi LIHAT membuka layar anggaran.
 *
 * Dipakai di dalam <ToastProvider>; `openBudget` biasanya `navigate('/anggaran')`.
 */
export function useBudgetThresholdToast(
  openBudget: () => void,
): (before: BudgetAlertItem[], after: BudgetAlertItem[]) => void {
  const { showToast } = useToast()
  return useCallback(
    (before, after) => {
      const payload = thresholdToast(detectThresholdCrossing(before, after))
      if (!payload) return
      showToast({
        message: payload.message,
        actionLabel: payload.actionLabel,
        onAction: openBudget,
      })
    },
    [openBudget, showToast],
  )
}
