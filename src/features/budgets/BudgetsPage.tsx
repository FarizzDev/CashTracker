import { AppBar, EmptyState } from '../../shared/ui'

/** Placeholder tab Anggaran (FEAT-03). */
export function BudgetsPage() {
  return (
    <>
      <AppBar title="Anggaran" />
      <EmptyState icon="👛" title="Belum ada anggaran">
        Progres anggaran per kategori menyusul di FEAT-03.
      </EmptyState>
    </>
  )
}
