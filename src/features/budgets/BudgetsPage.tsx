import { useCallback, useState } from 'react'
import { getAppDb } from '../../shared/db'
import { monthKey } from '../../shared/lib/date'
import { formatRupiah } from '../../shared/lib/money'
import { useAsyncData } from '../../shared/lib/useAsyncData'
import {
  Alert,
  AppBar,
  Button,
  Card,
  EmptyState,
  MonthPicker,
} from '../../shared/ui'
import {
  createCategoryRepo,
  type CategoryRepo,
} from '../categories/categoryRepo'
import { BudgetProgress } from './BudgetProgress'
import { createBudgetRepo, type BudgetRepo } from './budgetRepo'
import {
  budgetStatus,
  createBudgetQueries,
  type BudgetQueries,
} from './budgetStatus'
import './budgets.css'

export interface BudgetsPageDeps {
  budgetRepo: BudgetRepo
  budgetQueries: BudgetQueries
  categoryRepo: CategoryRepo
}

export interface BudgetsPageProps {
  /** Injeksi dependensi untuk test; default dibangun dari getAppDb(). */
  deps?: BudgetsPageDeps
}

async function defaultDeps(): Promise<BudgetsPageDeps> {
  const db = await getAppDb()
  return {
    budgetRepo: createBudgetRepo(db),
    budgetQueries: createBudgetQueries(db),
    categoryRepo: createCategoryRepo(db),
  }
}

/** Tab Anggaran (FEAT-03.1): total bulanan dan progres per kategori. */
export function BudgetsPage({ deps }: BudgetsPageProps) {
  const [month, setMonth] = useState(() => monthKey(new Date()))

  const load = useCallback(async () => {
    const source = deps ?? (await defaultDeps())
    const [budgets, spending, totalExpense, categories] = await Promise.all([
      source.budgetRepo.listByMonth(month),
      source.budgetQueries.spentByCategory(month),
      source.budgetQueries.totalExpense(month),
      source.categoryRepo.list({ includeArchived: true }),
    ])
    return { budgets, spending, totalExpense, categories }
  }, [deps, month])

  const { data, error, loading, reload } = useAsyncData(load)

  const totalBudget = data?.budgets.find((b) => b.categoryId === null) ?? null
  const perCategory = (data?.budgets ?? [])
    .filter((b) => b.categoryId !== null)
    .map((budget) => {
      const category =
        data?.categories.find((c) => c.id === budget.categoryId) ?? null
      const spent =
        data?.spending.find((s) => s.categoryId === budget.categoryId)
          ?.amountIdr ?? 0
      return {
        budget,
        name: category?.name ?? 'Tanpa kategori',
        icon: category?.icon ?? null,
        spent,
        percent: budgetStatus(spent, budget.amountIdr).percent,
      }
    })
    // Persentase terpakai tertinggi dulu; nama menjaga urutan stabil.
    .sort((a, b) => b.percent - a.percent || a.name.localeCompare(b.name))

  const aturButton = (
    // Form anggaran baru ada di FEAT-03-T05 (Wave 4): tombol sengaja disabled.
    <Button variant="secondary" block disabled>
      + Atur anggaran
    </Button>
  )

  return (
    <>
      <AppBar title="Anggaran" />
      <div className="budgets-page">
        <MonthPicker value={month} onChange={setMonth} />

        {error ? (
          <div className="budgets-page__status">
            <Alert variant="bad">Gagal memuat data.</Alert>
            <Button variant="secondary" onClick={reload}>
              Coba lagi
            </Button>
          </div>
        ) : loading && !data ? (
          <p className="budgets-page__status" aria-busy="true">
            Memuat…
          </p>
        ) : data && data.budgets.length === 0 ? (
          <EmptyState
            icon="👛"
            title="Belum ada anggaran"
            action={
              <Button variant="secondary" disabled>
                Atur anggaran
              </Button>
            }
          >
            Atur anggaran pertamamu untuk mulai memantau pengeluaran bulan ini.
          </EmptyState>
        ) : data ? (
          <>
            {totalBudget ? (
              <Card as="section" className="budgets-page__card">
                <BudgetProgress
                  name="Total bulanan"
                  spent={data.totalExpense}
                  limit={totalBudget.amountIdr}
                />
              </Card>
            ) : perCategory.length > 0 ? (
              <Card as="section" className="budgets-page__card">
                <p className="budgets-page__total">
                  Total pengeluaran bulan ini {formatRupiah(data.totalExpense)}
                </p>
                <p className="budgets-page__note">Belum ada anggaran total</p>
              </Card>
            ) : null}

            {perCategory.length > 0 && (
              <Card as="section" className="budgets-page__card">
                <h2 className="budgets-page__heading">Anggaran per kategori</h2>
                <ul className="budgets-page__list">
                  {perCategory.map((item) => (
                    <li key={item.budget.id}>
                      <BudgetProgress
                        name={item.name}
                        icon={item.icon}
                        spent={item.spent}
                        limit={item.budget.amountIdr}
                      />
                    </li>
                  ))}
                </ul>
              </Card>
            )}

            {aturButton}
          </>
        ) : null}
      </div>
    </>
  )
}
