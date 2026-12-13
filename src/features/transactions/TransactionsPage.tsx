import { useNavigate } from 'react-router'
import { AppBar, EmptyState } from '../../shared/ui'

/** Placeholder tab Transaksi (FEAT-01). */
export function TransactionsPage() {
  return (
    <>
      <AppBar title="Transaksi" />
      <EmptyState icon="🧾" title="Belum ada transaksi">
        Daftar dan form transaksi menyusul di FEAT-01.
      </EmptyState>
    </>
  )
}

/** Placeholder form tambah transaksi (FEAT-01), memakai form layout. */
export function TransactionFormPage() {
  const navigate = useNavigate()

  return (
    <>
      <AppBar title="Tambah Transaksi" onBack={() => void navigate(-1)} />
      <EmptyState icon="✍️" title="Form transaksi">
        Form nominal, kategori, dan catatan menyusul di FEAT-01.
      </EmptyState>
    </>
  )
}
