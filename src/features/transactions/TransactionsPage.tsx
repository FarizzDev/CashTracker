import { useCallback, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { getAppDb } from '../../shared/db'
import type { Category, CategoryType } from '../../shared/db'
import { createTransactionRepo, type TransactionRepo } from './transactionRepo'
import {
  createCategoryRepo,
  type CategoryRepo,
} from '../categories/categoryRepo'
import { monthKey } from '../../shared/lib/date'
import { useAsyncData } from '../../shared/lib/useAsyncData'
import {
  Alert,
  AppBar,
  Button,
  Chip,
  Fab,
  MonthPicker,
} from '../../shared/ui'
import { TransactionList } from './TransactionList'
import { NO_CATEGORY_PARAM } from './listParams'
import './transactions.css'

export interface TransactionsDeps {
  transactionRepo: TransactionRepo
  categoryRepo: CategoryRepo
}

export interface TransactionsPageProps {
  /** Repo palsu untuk test; default dibangun dari database aplikasi. */
  deps?: TransactionsDeps
}

async function defaultDeps(): Promise<TransactionsDeps> {
  const db = await getAppDb()
  return {
    transactionRepo: createTransactionRepo(db),
    categoryRepo: createCategoryRepo(db),
  }
}

const MONTH_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/

type TypeFilter = 'semua' | CategoryType

interface TransactionsData {
  transactions: Awaited<ReturnType<TransactionRepo['listByMonth']>>
  categories: Category[]
}

/** Daftar Transaksi (FEAT-01.2): filter bulan, tipe, kategori + daftar per tanggal. */
export function TransactionsPage({ deps }: TransactionsPageProps) {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const currentMonth = monthKey(new Date())

  const monthParam = searchParams.get('month')
  const month =
    monthParam && MONTH_PATTERN.test(monthParam) ? monthParam : currentMonth
  const categoryId = searchParams.get('category')

  const [type, setType] = useState<TypeFilter>('semua')

  const load = useCallback(async (): Promise<TransactionsData> => {
    const repos = deps ?? (await defaultDeps())
    // Kategori dimuat dulu: filter kategori dari URL yang tidak dikenal
    // diabaikan, dan kategori terarsip tetap dianggap dikenal.
    const categories = await repos.categoryRepo.list({ includeArchived: true })
    // Drill-down dari Grafik: ?category=tanpa berarti hanya transaksi tanpa
    // kategori (tidak punya id, jadi pakai penanda khusus).
    const categoryFilter =
      categoryId === NO_CATEGORY_PARAM
        ? null
        : categoryId !== null && categories.some((c) => c.id === categoryId)
          ? categoryId
          : undefined
    const transactions = await repos.transactionRepo.listByMonth({
      month,
      ...(type !== 'semua' ? { type } : {}),
      ...(categoryFilter !== undefined ? { categoryId: categoryFilter } : {}),
    })
    return { transactions, categories }
  }, [deps, month, type, categoryId])

  const { data, error, loading, reload } = useAsyncData(load)

  /** Ganti satu query param tanpa menambah riwayat (replace). */
  const setParam = useCallback(
    (key: string, value: string | null) => {
      setSearchParams(
        (previous) => {
          const next = new URLSearchParams(previous)
          if (value === null) next.delete(key)
          else next.set(key, value)
          return next
        },
        { replace: true },
      )
    },
    [setSearchParams],
  )

  const categories = useMemo(() => data?.categories ?? [], [data])

  const categoriesById = useMemo(
    () => new Map(categories.map((category) => [category.id, category])),
    [categories],
  )

  // Chip kategori dari URL hanya aktif bila kategorinya dikenal (termasuk
  // yang terarsip) supaya filter terarsip tetap bisa dibatalkan.
  const activeCategory =
    categoryId !== null && categoriesById.has(categoryId) ? categoryId : null

  const categoryChips = categories.filter(
    (category) =>
      (type === 'semua' || category.type === type) &&
      (!category.archived || category.id === activeCategory),
  )

  const selectType = (next: TypeFilter) => {
    setType(next)
    if (categoryId !== null) setParam('category', null)
  }

  const toggleCategory = (id: string) => {
    setParam('category', categoryId === id ? null : id)
  }

  return (
    <>
      <AppBar
        title="Transaksi"
        // Drill-down dari Grafik (?category=) bisa kembali ke halaman asal.
        onBack={categoryId !== null ? () => void navigate(-1) : undefined}
      />

      <div className="tx-page">
        <div className="tx-page__month">
          <MonthPicker
            value={month}
            onChange={(value) => setParam('month', value)}
          />
        </div>

        <div
          className="tx-page__filters"
          role="group"
          aria-label="Filter transaksi"
        >
          <Chip
            on={type === 'semua' && activeCategory === null}
            onClick={() => selectType('semua')}
          >
            Semua
          </Chip>
          <Chip on={type === 'masuk'} onClick={() => selectType('masuk')}>
            Masuk
          </Chip>
          <Chip on={type === 'keluar'} onClick={() => selectType('keluar')}>
            Keluar
          </Chip>
          {categoryChips.map((category) => (
            <Chip
              key={category.id}
              on={category.id === activeCategory}
              onClick={() => toggleCategory(category.id)}
            >
              {category.icon ? `${category.icon} ` : ''}
              {category.name}
            </Chip>
          ))}
        </div>

        {error ? (
          <div className="tx-page__error">
            <Alert variant="bad">Gagal memuat data.</Alert>
            <Button variant="secondary" onClick={reload}>
              Coba lagi
            </Button>
          </div>
        ) : !data ? (
          <p className="tx-page__loading" aria-busy={loading}>
            Memuat…
          </p>
        ) : (
          <TransactionList
            transactions={data.transactions}
            categoriesById={categoriesById}
            onSelect={(tx) => void navigate(`/transaksi/baru?id=${tx.id}`)}
            emptyTitle="Belum ada transaksi bulan ini"
          />
        )}
      </div>

      <Fab
        label="Tambah transaksi"
        onClick={() => void navigate('/transaksi/baru')}
      />
    </>
  )
}

