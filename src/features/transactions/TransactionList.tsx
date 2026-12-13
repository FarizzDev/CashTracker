import { useState, type ReactNode } from 'react'
import type { Category, Transaction } from '../../shared/db'
import { Button, DateGroupHeader, EmptyState } from '../../shared/ui'
import { formatLongDate } from './formatDate'
import { groupByDate } from './groupByDate'
import { TransactionItem } from './TransactionItem'
import './transactions.css'

export interface TransactionListProps {
  transactions: Transaction[]
  categoriesById: ReadonlyMap<string, Category>
  onSelect?: (transaction: Transaction) => void
  emptyTitle?: string
  emptyText?: ReactNode
  emptyAction?: ReactNode
  /**
   * Jumlah baris yang dirender dulu sebelum tombol "tampilkan lebih banyak"
   * (FEAT-01-T09: jaga daftar ribuan transaksi tetap responsif). 0 = semua.
   */
  initialCount?: number
}

/** Jumlah baris default yang dirender sekaligus. */
export const DEFAULT_RENDER_COUNT = 200

/** Daftar transaksi dikelompokkan per tanggal dengan header grup. */
export function TransactionList({
  transactions,
  categoriesById,
  onSelect,
  emptyTitle,
  emptyText,
  emptyAction,
  initialCount = DEFAULT_RENDER_COUNT,
}: TransactionListProps) {
  const [limit, setLimit] = useState(initialCount)

  if (transactions.length === 0) {
    return (
      <EmptyState
        icon="🧾"
        title={emptyTitle ?? 'Belum ada transaksi'}
        action={emptyAction}
      >
        {emptyText}
      </EmptyState>
    )
  }

  // Batas render sederhana (bukan virtualisasi): cukup untuk menjaga daftar
  // 2000 item tetap responsif. 0 atau negatif berarti tampilkan semua.
  const visible = limit > 0 ? transactions.slice(0, limit) : transactions
  const remaining = transactions.length - visible.length
  const groups = groupByDate(visible)

  return (
    <div className="tx-list">
      {groups.map((group) => (
        <section key={group.date} className="tx-list__group">
          <DateGroupHeader>{formatLongDate(group.date)}</DateGroupHeader>
          <ul className="tx-list__items">
            {group.items.map((tx) => (
              <li key={tx.id}>
                <TransactionItem
                  transaction={tx}
                  category={
                    tx.categoryId
                      ? (categoriesById.get(tx.categoryId) ?? null)
                      : null
                  }
                  onSelect={onSelect}
                />
              </li>
            ))}
          </ul>
        </section>
      ))}
      {remaining > 0 && (
        <div className="tx-page__show-more">
          <Button
            variant="secondary"
            onClick={() => setLimit((value) => value + DEFAULT_RENDER_COUNT)}
          >
            Tampilkan {remaining} transaksi lagi
          </Button>
        </div>
      )}
    </div>
  )
}
