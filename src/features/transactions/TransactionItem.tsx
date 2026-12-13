import type { Category, Transaction } from '../../shared/db'
import { cx } from '../../shared/lib/cx'
import { formatRupiah } from '../../shared/lib/money'
import { formatShortDate } from './formatDate'
import './transactions.css'

export interface TransactionItemProps {
  transaction: Transaction
  /** Kategori transaksi; null bila tanpa kategori atau tidak ditemukan. */
  category?: Category | null
  /** Bila diisi, item menjadi tombol yang bisa diketuk. */
  onSelect?: (transaction: Transaction) => void
}

/** Satu baris transaksi: ikon kategori, nama, catatan, tanggal, nominal. */
export function TransactionItem({
  transaction,
  category,
  onSelect,
}: TransactionItemProps) {
  const isIncome = transaction.type === 'masuk'
  const amountText = isIncome
    ? `+${formatRupiah(transaction.amountIdr)}`
    : formatRupiah(-transaction.amountIdr)

  const content = (
    <>
      <span className="tx-item__icon" aria-hidden="true">
        {category?.icon ?? '💸'}
      </span>
      <span className="tx-item__body">
        <span className="tx-item__name">
          {category?.name ?? 'Tanpa kategori'}
          {transaction.note && (
            <span className="tx-item__note"> · {transaction.note}</span>
          )}
        </span>
        <span className="tx-item__date">
          {formatShortDate(transaction.date)}
        </span>
      </span>
      <span
        className={cx(
          'tx-item__amount',
          isIncome ? 'tx-item__amount--in' : 'tx-item__amount--out',
        )}
      >
        {amountText}
      </span>
    </>
  )

  if (onSelect) {
    return (
      <button
        type="button"
        className="tx-item"
        onClick={() => onSelect(transaction)}
      >
        {content}
      </button>
    )
  }

  return <div className="tx-item">{content}</div>
}
