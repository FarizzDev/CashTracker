/** Arah arus uang: 'masuk' = pemasukan, 'keluar' = pengeluaran. */
export type CategoryType = 'masuk' | 'keluar'

/** Kategori transaksi. */
export interface Category {
  id: string
  name: string
  type: CategoryType
  icon: string | null
  isDefault: boolean
  archived: boolean
  createdAt: string
  updatedAt: string
}

/** Transaksi catatan uang masuk/keluar. amountIdr selalu integer rupiah. */
export interface Transaction {
  id: string
  type: CategoryType
  amountIdr: number
  categoryId: string | null
  /** Format YYYY-MM-DD. */
  date: string
  note: string | null
  createdAt: string
  updatedAt: string
}

/** Anggaran per bulan (format YYYY-MM), opsional per kategori. */
export interface Budget {
  id: string
  /** Format YYYY-MM. */
  month: string
  categoryId: string | null
  amountIdr: number
  createdAt: string
  updatedAt: string
}
