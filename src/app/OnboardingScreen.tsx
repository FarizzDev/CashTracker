import { useEffect, useState } from 'react'
import { Alert, Button } from '../shared/ui'
import { getPreference, setPreference } from './preferences'
import { ONBOARDING_KEY } from './onboarding-keys'

/**
 * Layar perkenalan sekali jalan. Flag disimpan di Preferences (native
 * DataStore / localStorage di web); sebelum flag terbaca layar tidak
 * ditampilkan agar tidak berkedip.
 */
export function OnboardingScreen({ onDone }: { onDone: () => void }) {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    let cancelled = false
    void getPreference(ONBOARDING_KEY).then((value) => {
      if (!cancelled && value !== 'true') setVisible(true)
    })
    return () => {
      cancelled = true
    }
  }, [])

  if (!visible) return null

  const start = () => {
    void setPreference(ONBOARDING_KEY, 'true')
    onDone()
  }

  return (
    <div className="app-shell app-onboarding">
      <main className="app-shell__content app-onboarding__body">
        <h1 className="app-onboarding__title">
          Selamat datang di Cash Tracker
        </h1>
        <p className="app-onboarding__text">
          Catat pemasukan dan pengeluaran, atur anggaran, dan lihat grafik
          keuanganmu.
        </p>
        <Alert variant="info">Data hanya tersimpan di HP ini</Alert>
      </main>
      <div className="app-onboarding__action">
        <Button block onClick={start}>
          Mulai
        </Button>
      </div>
    </div>
  )
}
