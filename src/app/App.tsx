import {
  lazy,
  Suspense,
  useEffect,
  useState,
  type ComponentType,
  type LazyExoticComponent,
} from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import { BudgetsPage } from '../features/budgets/BudgetsPage'
import { CategoriesPage } from '../features/categories/CategoriesPage'
import { ChartsPage } from '../features/charts/ChartsPage'
import { HomePage } from '../features/home/HomePage'
import { SettingsPage } from '../features/settings/SettingsPage'
import { AboutPage, LocalDataNoticePage } from '../features/settings/info-pages'
import { TransactionsPage } from '../features/transactions/TransactionsPage'
import { TransactionFormPage } from '../features/transactions/TransactionFormPage'
import { ToastProvider } from '../shared/ui'
import { FormLayout } from './layout/FormLayout'
import { TabLayout } from './layout/TabLayout'
import { OnboardingScreen } from './OnboardingScreen'
import { ONBOARDING_KEY } from './onboarding-keys'
import { getPreference } from './preferences'

// Halaman dev hanya ada saat `npm run dev`; dibuang dari build produksi.
const devPages: Record<string, LazyExoticComponent<ComponentType>> | null =
  import.meta.env.DEV
    ? {
        '/dev/tokens': lazy(() => import('../shared/ui/TokensPage')),
        '/dev/components': lazy(() => import('../shared/ui/ComponentsPage')),
      }
    : null

function DevPageRoute() {
  const DevPage = devPages?.[window.location.pathname]
  return DevPage ? (
    <Suspense fallback={null}>
      <DevPage />
    </Suspense>
  ) : null
}

/**
 * Gerbang onboarding: tampil sekali sampai flag tersimpan. Selama flag
 * dibaca belum selesai, aplikasi tidak dirender agar tidak berkedip.
 */
function useOnboarding() {
  const [state, setState] = useState<'loading' | 'show' | 'done'>('loading')

  useEffect(() => {
    let cancelled = false
    void getPreference(ONBOARDING_KEY).then((value) => {
      if (!cancelled) setState(value === 'true' ? 'done' : 'show')
    })
    return () => {
      cancelled = true
    }
  }, [])

  return { state, finish: () => setState('done') }
}

export function AppRoutes() {
  return (
    <ToastProvider>
      <Routes>
      {devPages && <Route path="/dev/*" element={<DevPageRoute />} />}
      <Route element={<TabLayout />}>
        <Route index element={<HomePage />} />
        <Route path="transaksi" element={<TransactionsPage />} />
        <Route path="anggaran" element={<BudgetsPage />} />
        <Route path="grafik" element={<ChartsPage />} />
      </Route>
      <Route element={<FormLayout />}>
        <Route path="transaksi/baru" element={<TransactionFormPage />} />
        <Route path="pengaturan" element={<SettingsPage />} />
        <Route path="pengaturan/kategori" element={<CategoriesPage />} />
        <Route path="pengaturan/tentang" element={<AboutPage />} />
        <Route path="pengaturan/data" element={<LocalDataNoticePage />} />
      </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </ToastProvider>
  )
}

export function App() {
  // Halaman dev tetap bisa dibuka langsung tanpa onboarding.
  if (devPages?.[window.location.pathname]) {
    return (
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    )
  }

  return <AppGate />
}

function AppGate() {
  const { state, finish } = useOnboarding()

  if (state === 'loading') return null
  if (state === 'show') return <OnboardingScreen onDone={finish} />

  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  )
}
