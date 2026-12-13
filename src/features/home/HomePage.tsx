import { useNavigate } from 'react-router'
import { AppBar, EmptyState } from '../../shared/ui'
import { SettingsIcon } from '../../shared/ui/icons'

/** Beranda sementara: judul aplikasi + akses pengaturan. */
export function HomePage() {
  const navigate = useNavigate()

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
      <EmptyState icon="💰" title="Belum ada transaksi">
        Saldo dan ringkasan bulan ini akan tampil di sini.
      </EmptyState>
    </>
  )
}
