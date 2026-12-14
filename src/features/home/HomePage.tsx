import { useCallback } from 'react'
import { useNavigate } from 'react-router'
import { getAppDb } from '../../shared/db'
import type { Category, Transaction } from '../../shared/db'
import type { TransactionRepo } from '../transactions/transactionRepo'
import { createTransactionRepo } from '../transactions/transactionRepo'
import type { CategoryRepo } from '../categories/categoryRepo'
import { createCategoryRepo } from '../categories/categoryRepo'
import { monthKey } from '../../shared/lib/date'
import { formatRupiah } from '../../shared/lib/money'
import { useAsyncData } from '../../shared/lib/useAsyncData'
import { Alert, AppBar, Button, Card, EmptyState, Fab } from '../../shared/ui'
import { SettingsIcon } from '../../shared/ui/icons'
import { TransactionItem } from '../transactions/TransactionItem'
import type { BudgetRepo } from '../budgets/budgetRepo'
import { createBudgetRepo } from '../budgets/budgetRepo'
import type { BudgetQueries } from '../budgets/budgetStatus'
import { createBudgetQueries } from '../budgets/budgetStatus'
import {
  loadOverBudgetItems,
  type BudgetAlertItem,
} from '../budgets/useBudgetAlerts'
import './home.css'

export interface HomeDeps {
  transactionRepo: TransactionRepo
  categoryRepo: CategoryRepo
  /** Opsional di test lama; default selalu diisi dari database. */
  budgetRepo?: BudgetRepo
  budgetQueries?: BudgetQueries
}

export interface HomePageProps {
  /** Repo palsu untuk test; default dibangun dari database aplikasi. */
  deps?: HomeDeps
}

async function defaultDeps(): Promise<HomeDeps> {
  const db = await getAppDb()
  return {
    transactionRepo: createTransactionRepo(db),
    categoryRepo: createCategoryRepo(db),
    budgetRepo: createBudgetRepo(db),
    budgetQueries: createBudgetQueries(db),
  }
}

interface HomeData {
  summary: { income: number; expense: number; balance: number }
  latest: Transaction[]
  categories: Category[]
  exceededBudgets: BudgetAlertItem[]
}

/** Beranda (FEAT-01.1): ringkasan bulan ini, transaksi terbaru, FAB tambah. */
export function HomePage({ deps }: HomePageProps) {
  const navigate = useNavigate()
  const month = monthKey(new Date())

  const load = useCallback(async (): Promise<HomeData> => {
    const repos = deps ?? (await defaultDeps())
    const [summary, latest, categories, exceededBudgets] = await Promise.all([
      repos.transactionRepo.summaryForMonth(month),
      repos.transactionRepo.latest(5),
      repos.categoryRepo.list({ includeArchived: true }),
      repos.budgetRepo && repos.budgetQueries
        ? loadOverBudgetItems(repos.budgetRepo, repos.budgetQueries, month).catch(
            () => [] as BudgetAlertItem[],
          )
        : Promise.resolve([] as BudgetAlertItem[]),
    ])
    return { summary, latest, categories, exceededBudgets }
  }, [deps, month])

  const { data, error, loading, reload } = useAsyncData(load)

  const categoriesById = new Map(
    (data?.categories ?? []).map((category) => [category.id, category]),
  )

  return (
    <>
      <AppBar
        title="Cash Tracker"
        action={
          <button
            type="button"
            className="ui-appbar__back"
            aria-label="Pengaturan"
            onClick={() => void navigate('/pengaturan')}
          >
            <SettingsIcon />
          </button>
        }
      />

      <div className="home">
        {error ? (
          <div className="home__error">
            <Alert variant="bad">Gagal memuat data. {error instanceof Error ? error.message : String(error)}</Alert>
            <Button variant="secondary" onClick={reload}>
              Coba lagi
            </Button>
          </div>
        ) : !data ? (
          <p className="home__loading" aria-busy={loading}>
            Memuat…
          </p>
        ) : (
          <>
            <Card as="section" className="home__summary">
              <p className="home__summary-label">Saldo bulan ini</p>
              <p className="home__summary-balance">
                {formatRupiah(data.summary.balance)}
              </p>
              <dl className="home__summary-row">
                <div className="home__summary-item">
                  <dt>Masuk</dt>
                  <dd className="home__summary-in">
                    {formatRupiah(data.summary.income)}
                  </dd>
                </div>
                <div className="home__summary-item">
                  <dt>Keluar</dt>
                  <dd className="home__summary-out">
                    {formatRupiah(data.summary.expense)}
                  </dd>
                </div>
              </dl>
            </Card>

            {data.exceededBudgets.length > 0 && (
              <Alert variant="bad">
                {data.exceededBudgets.map((item) => {
                  const label =
                    item.categoryId === null
                      ? 'Total bulanan'
                      : (categoriesById.get(item.categoryId)?.name ??
                        'Kategori')
                  return (
                    <p key={item.categoryId ?? '__total__'}>
                      Anggaran {label} terlewati {formatRupiah(item.over)}.
                    </p>
                  )
                })}
                <Button
                  variant="text"
                  onClick={() => void navigate('/anggaran')}
                >
                  LIHAT
                </Button>
              </Alert>
            )}

            <section className="home__latest" aria-label="Terbaru">
              <div className="home__latest-head">
                <h2 className="home__section-title">Terbaru</h2>
                {data.latest.length > 0 && (
                  <Button
                    variant="text"
                    onClick={() => void navigate('/transaksi')}
                  >
                    Lihat semua
                  </Button>
                )}
              </div>

              {data.latest.length === 0 ? (
                <EmptyState
                  icon="💰"
                  title="Belum ada transaksi"
                  action={
                    <Button onClick={() => void navigate('/transaksi/baru')}>
                      Catat transaksi pertama
                    </Button>
                  }
                />
              ) : (
                <Card>
                  <ul className="home__latest-list">
                    {data.latest.map((tx) => (
                      <li key={tx.id}>
                        <TransactionItem
                          transaction={tx}
                          category={
                            tx.categoryId
                              ? (categoriesById.get(tx.categoryId) ?? null)
                              : null
                          }
                          onSelect={() =>
                            void navigate(`/transaksi/baru?id=${tx.id}`)
                          }
                        />
                      </li>
                    ))}
                  </ul>
                </Card>
              )}
            </section>
          </>
        )}
      </div>

      <Fab
        label="Tambah transaksi"
        onClick={() => void navigate('/transaksi/baru')}
      />
    </>
  )
}
