import { AppBar, EmptyState } from '../../shared/ui'

/** Placeholder tab Grafik (FEAT-04). */
export function ChartsPage() {
  return (
    <>
      <AppBar title="Grafik" />
      <EmptyState icon="📊" title="Belum ada data grafik">
        Grafik pengeluaran per kategori menyusul di FEAT-04.
      </EmptyState>
    </>
  )
}
