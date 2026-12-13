import { useNavigate } from 'react-router'
import { AppBar, EmptyState } from '../../shared/ui'

function InfoPage({
  title,
  icon,
  text,
}: {
  title: string
  icon: string
  text: string
}) {
  const navigate = useNavigate()

  return (
    <>
      <AppBar title={title} onBack={() => void navigate(-1)} />
      <EmptyState icon={icon} title={title}>
        {text}
      </EmptyState>
    </>
  )
}

export function AboutPage() {
  return (
    <InfoPage
      title="Tentang aplikasi"
      icon="ℹ️"
      text="Cash Tracker v0.1.0 — pencatat keuangan offline sederhana."
    />
  )
}

export function LocalDataNoticePage() {
  return (
    <InfoPage
      title="Peringatan data lokal"
      icon="⚠️"
      text="Data hanya tersimpan di HP ini. Cadangkan sebelum ganti perangkat."
    />
  )
}
