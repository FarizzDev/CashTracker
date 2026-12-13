import type { ReactNode } from 'react'
import type { Category, Transaction } from '../../shared/db'
import { DateGroupHeader, EmptyState } from '../../shared/ui'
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
}

/** Daftar transaksi dikelompokkan per tanggal dengan header grup. */
export function TransactionList({
  transactions,
  categoriesById,
  onSelect,
  emptyTitle,
  emptyText,
  emptyAction,
}: TransactionListProps) {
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

  const groups = groupByDate(transactions)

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
    </div>
  )
}
