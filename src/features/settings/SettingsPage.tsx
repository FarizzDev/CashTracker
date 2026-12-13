import { useNavigate } from 'react-router'
import { AppBar } from '../../shared/ui'
import { ChevronRightIcon } from '../../shared/ui/icons'

function SettingsRow({
  label,
  onClick,
}: {
  label: string
  onClick: () => void
}) {
  return (
    <li>
      <button type="button" className="app-settings__row" onClick={onClick}>
        <span>{label}</span>
        <ChevronRightIcon />
      </button>
    </li>
  )
}

/** Layar pengaturan: daftar kartu aksi (FEAT-00-T11). */
export function SettingsPage() {
  const navigate = useNavigate()

  return (
    <>
      <AppBar title="Pengaturan" onBack={() => void navigate(-1)} />
      <ul className="app-settings__list">
        <SettingsRow
          label="Kelola kategori"
          onClick={() => void navigate('/pengaturan/kategori')}
        />
        <SettingsRow
          label="Tentang aplikasi"
          onClick={() => void navigate('/pengaturan/tentang')}
        />
        <SettingsRow
          label="Peringatan data lokal"
          onClick={() => void navigate('/pengaturan/data')}
        />
      </ul>
    </>
  )
}
