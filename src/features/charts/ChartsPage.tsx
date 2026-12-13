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
import { BarChart, type BarChartItem } from './BarChart'
import { createChartQueries, type ChartQueries } from './chartQueries'
import './charts-page.css'

export interface ChartsPageDeps {
  chartQueries: ChartQueries
}

export interface ChartsPageProps {
  /** Injeksi dependensi untuk test; default dibangun dari getAppDb(). */
  deps?: ChartsPageDeps
}

async function defaultDeps(): Promise<ChartsPageDeps> {
  const db = await getAppDb()
  return { chartQueries: createChartQueries(db) }
}

/** Tab Grafik (FEAT-04.1): ringkasan bulan dan pengeluaran per kategori. */
export function ChartsPage({ deps }: ChartsPageProps) {
  const [month, setMonth] = useState(() => monthKey(new Date()))

  const load = useCallback(async () => {
    const source = deps ?? (await defaultDeps())
    const [totals, byCategory] = await Promise.all([
      source.chartQueries.totalsByType(month),
      source.chartQueries.expenseByCategory(month),
    ])
    return { totals, byCategory }
  }, [deps, month])

  const { data, error, loading, reload } = useAsyncData(load)

  const totals = data?.totals ?? { income: 0, expense: 0 }
  const byCategory = data?.byCategory ?? []
  const empty = data !== null && totals.income === 0 && totals.expense === 0

  const comparisonItems: BarChartItem[] = [
    { label: 'Masuk', value: totals.income, color: 'teal' },
    { label: 'Keluar', value: totals.expense, color: 'rose' },
  ]

  const categoryItems: BarChartItem[] = byCategory.map((row) => ({
    label: row.icon ? `${row.icon} ${row.categoryName}` : row.categoryName,
    value: row.amountIdr,
    color: 'rose',
  }))

  return (
    <>
      <AppBar title="Grafik" />
      <div className="charts-page">
        <MonthPicker value={month} onChange={setMonth} />

        {error ? (
          <div className="charts-page__status">
            <Alert variant="bad">Gagal memuat data.</Alert>
            <Button variant="secondary" onClick={reload}>
              Coba lagi
            </Button>
          </div>
        ) : loading && !data ? (
          <p className="charts-page__status" aria-busy="true">
            Memuat…
          </p>
        ) : empty ? (
          <EmptyState icon="📊" title="Belum ada data untuk digambar">
            Catat pemasukan atau pengeluaran bulan ini untuk melihat grafiknya.
          </EmptyState>
        ) : data ? (
          <>
            <Card as="section" className="charts-page__card">
              <h2 className="charts-page__heading">Masuk vs Keluar</h2>
              <BarChart items={comparisonItems} formatValue={formatRupiah} />
              <p className="charts-page__diff">
                Selisih {formatRupiah(totals.income - totals.expense)}
              </p>
            </Card>

            <Card as="section" className="charts-page__card">
              <h2 className="charts-page__heading">Pengeluaran per kategori</h2>
              {categoryItems.length === 0 ? (
                <p className="charts-page__empty">
                  Belum ada pengeluaran bulan ini
                </p>
              ) : (
                <BarChart items={categoryItems} formatValue={formatRupiah} />
              )}
            </Card>
          </>
        ) : null}
      </div>
    </>
  )
}
