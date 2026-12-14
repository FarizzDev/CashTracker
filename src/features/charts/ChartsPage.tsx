import { useCallback, useState } from 'react'
import { useNavigate } from 'react-router'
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
  Segmented,
} from '../../shared/ui'
import { NO_CATEGORY_PARAM } from '../transactions/listParams'
import { BarChart, type BarChartItem } from './BarChart'
import { barChartRows } from './barChartData'
import {
  createChartQueries,
  deltaText,
  previousMonthKey,
  type CategoryExpense,
  type ChartQueries,
  type TotalByType,
} from './chartQueries'
import { DonutChart, type DonutMode } from './DonutChart'
import type { DonutSegmentInput } from './donutData'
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

interface ModeCategory {
  /** Kunci stabil: id kategori, atau 'tanpa' untuk transaksi tanpa kategori. */
  key: string
  /** Nilai param ?category= saat drill-down. */
  categoryId: string | null
  name: string
  icon: string | null
  amountIdr: number
}

interface ChartsData {
  totals: TotalByType
  previousTotals: TotalByType
  byCategory: CategoryExpense[]
  incomeByCategory: CategoryExpense[]
  previousExpenseByCategory: CategoryExpense[]
  previousIncomeByCategory: CategoryExpense[]
}

/** Kunci kategori yang sama dipakai segmen donat dan kartu kategori. */
function categoryKey(categoryId: string | null): string {
  return categoryId ?? NO_CATEGORY_PARAM
}

/** Baris kategori pengeluaran → bentuk seragam untuk donat. */
function toModeCategory(row: CategoryExpense): ModeCategory {
  return {
    key: categoryKey(row.categoryId),
    categoryId: row.categoryId,
    name: row.categoryName,
    icon: row.icon,
    amountIdr: row.amountIdr,
  }
}

/**
 * Tampilan "Lihat sebagai daftar": data grafik sebagai teks daftar berisi
 * semua angkanya (nilai, persen, dan seri pembanding bila ada), untuk
 * pengguna pembaca layar. Memakai normalisasi yang sama dengan BarChart.
 */
function ChartDataList({
  label,
  items,
  seriesLabel,
  compareLabel,
}: {
  label: string
  items: readonly BarChartItem[]
  seriesLabel?: string
  compareLabel?: string
}) {
  const rows = barChartRows(items)

  return (
    <dl className="charts-page__list" aria-label={label}>
      {rows.map((row, index) => (
        <div className="charts-page__list-row" key={`${row.label}-${index}`}>
          <dt className="charts-page__list-label">{row.label}</dt>
          <dd className="charts-page__list-value">
            {seriesLabel ? `${seriesLabel}: ` : ''}
            {formatRupiah(row.value)} ({row.percent}%)
            {row.compare !== null && (
              <>
                {' · '}
                {compareLabel ? `${compareLabel}: ` : ''}
                {formatRupiah(row.compare)} ({row.comparePercent ?? 0}%)
              </>
            )}
          </dd>
        </div>
      ))}
    </dl>
  )
}

/**
 * Tab Grafik (FEAT-04.1): ringkasan bulan, per kategori, dan perbandingan
 * dengan bulan lalu. Segmented control mengganti donat antara pengeluaran
 * dan pemasukan; kartu kategori bisa diketuk untuk membuka daftar transaksi
 * terfilter (FEAT-04.2).
 */
export function ChartsPage({ deps }: ChartsPageProps) {
  const navigate = useNavigate()
  const [month, setMonth] = useState(() => monthKey(new Date()))
  const [mode, setMode] = useState<DonutMode>('keluar')
  const [asList, setAsList] = useState(false)

  const load = useCallback(async (): Promise<ChartsData> => {
    const source = deps ?? (await defaultDeps())
    const previousMonth = previousMonthKey(month)
    const [
      totals,
      previousTotals,
      byCategory,
      incomeByCategory,
      previousExpenseByCategory,
      previousIncomeByCategory,
    ] = await Promise.all([
      source.chartQueries.totalsByType(month),
      source.chartQueries.totalsByType(previousMonth),
      source.chartQueries.expenseByCategory(month),
      source.chartQueries.incomeByCategory(month),
      source.chartQueries.expenseByCategory(previousMonth),
      source.chartQueries.incomeByCategory(previousMonth),
    ])
    return {
      totals,
      previousTotals,
      byCategory,
      incomeByCategory,
      previousExpenseByCategory,
      previousIncomeByCategory,
    }
  }, [deps, month])

  const { data, error, loading, reload } = useAsyncData(load)

  const totals = data?.totals ?? { income: 0, expense: 0 }
  const previousTotals = data?.previousTotals ?? { income: 0, expense: 0 }
  const byCategory = data?.byCategory ?? []
  const incomeByCategory = data?.incomeByCategory ?? []
  const previousExpenseByCategory = data?.previousExpenseByCategory ?? []
  const previousIncomeByCategory = data?.previousIncomeByCategory ?? []
  const empty = data !== null && totals.income === 0 && totals.expense === 0

  // Kartu perbandingan hanya tampil bila bulan lalu punya data.
  const hasPrevious = previousTotals.income > 0 || previousTotals.expense > 0
  const comparisonDelta = deltaText(totals.expense, previousTotals.expense)

  const comparisonItems: BarChartItem[] = [
    { label: 'Masuk', value: totals.income, color: 'teal' },
    { label: 'Keluar', value: totals.expense, color: 'rose' },
  ]

  const previousItems: BarChartItem[] = [
    {
      label: 'Keluar',
      value: totals.expense,
      color: 'rose',
      compareValue: previousTotals.expense,
      compareColor: 'grey',
    },
  ]


  // Data donat mengikuti mode aktif.
  const modeCategories =
    (mode === 'keluar' ? byCategory : incomeByCategory).map(toModeCategory)
  const previousModeCategories =
    (mode === 'keluar' ? previousExpenseByCategory : previousIncomeByCategory).map(toModeCategory)
  const modeTotal = mode === 'keluar' ? totals.expense : totals.income
  const previousModeTotal =
    mode === 'keluar' ? previousTotals.expense : previousTotals.income

  const donutItems: DonutSegmentInput[] = modeCategories.map((row) => ({
    key: row.key,
    label: row.name,
    icon: row.icon,
    value: row.amountIdr,
  }))
  const donutPreviousItems: DonutSegmentInput[] = previousModeCategories.map(
    (row) => ({ key: row.key, label: row.name, icon: row.icon, value: row.amountIdr }),
  )

  /**
   * Ketuk kartu kategori → Daftar Transaksi terfilter kategori dan bulan
   * yang sedang dilihat. Transaksi tanpa kategori memakai param khusus.
   */
  const openCategory = (key: string) => {
    const row = modeCategories.find((category) => category.key === key)
    if (!row) return
    const params = new URLSearchParams({ month })
    params.set('category', row.categoryId ?? NO_CATEGORY_PARAM)
    void navigate(`/transaksi?${params.toString()}`)
  }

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
              <div className="charts-page__card-head">
                <h2 className="charts-page__heading">
                  {mode === 'keluar'
                    ? 'Pengeluaran per kategori'
                    : 'Pemasukan per kategori'}
                </h2>
                <Segmented
                  label="Jenis data grafik"
                  options={[
                    { value: 'keluar', label: 'Pengeluaran' },
                    { value: 'masuk', label: 'Pemasukan' },
                  ]}
                  value={mode}
                  onChange={(value) => setMode(value as DonutMode)}
                  className="charts-page__mode"
                />
              </div>
              <DonutChart
                items={donutItems}
                total={modeTotal}
                previousTotal={previousModeTotal}
                previousItems={donutPreviousItems}
                mode={mode}
                label={
                  mode === 'keluar'
                    ? 'Pengeluaran per kategori'
                    : 'Pemasukan per kategori'
                }
                onSelectCategory={openCategory}
              />
            </Card>

            <Card as="section" className="charts-page__card">
              <h2 className="charts-page__heading">Masuk vs Keluar</h2>
              {asList ? (
                <ChartDataList
                  label="Masuk vs Keluar"
                  items={comparisonItems}
                />
              ) : (
                <BarChart items={comparisonItems} formatValue={formatRupiah} />
              )}
              <p className="charts-page__diff">
                Selisih {formatRupiah(totals.income - totals.expense)}
              </p>
            </Card>

            {hasPrevious && (
              <Card as="section" className="charts-page__card">
                <h2 className="charts-page__heading">Dibanding bulan lalu</h2>
                {asList ? (
                  <ChartDataList
                    label="Dibanding bulan lalu"
                    items={previousItems}
                    seriesLabel="Bulan ini"
                    compareLabel="Bulan lalu"
                  />
                ) : (
                  <BarChart
                    items={previousItems}
                    seriesLabel="Bulan ini"
                    compareLabel="Bulan lalu"
                    formatValue={formatRupiah}
                  />
                )}
                {comparisonDelta && (
                  <p className="charts-page__diff">{comparisonDelta}</p>
                )}
              </Card>
            )}

            <div className="charts-page__view-toggle">
              <Button
                variant="text"
                aria-pressed={asList}
                onClick={() => setAsList((value) => !value)}
              >
                {asList ? 'Lihat sebagai grafik' : 'Lihat sebagai daftar'}
              </Button>
            </div>
          </>
        ) : null}
      </div>
    </>
  )
}
