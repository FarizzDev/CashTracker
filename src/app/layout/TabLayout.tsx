import { Suspense } from 'react'
import { Outlet, useLocation } from 'react-router'
import { BottomNav } from '../../shared/ui'
import {
  ChartIcon,
  HomeIcon,
  TransactionsIcon,
  WalletIcon,
} from '../../shared/ui/icons'
import { useAndroidBack } from '../useAndroidBack'

const TAB_ITEMS = [
  { to: '/', label: 'Beranda', icon: <HomeIcon /> },
  { to: '/transaksi', label: 'Transaksi', icon: <TransactionsIcon /> },
  { to: '/anggaran', label: 'Anggaran', icon: <WalletIcon /> },
  { to: '/grafik', label: 'Grafik', icon: <ChartIcon /> },
]

/**
 * Kerangka layar bertab: AppBar dibawa tiap halaman (bisa beda judul/aksi),
 * konten di `<Outlet>`, BottomNav tetap di bawah memakai safe-area inset.
 */
export function TabLayout() {
  useAndroidBack()
  const { pathname } = useLocation()

  return (
    <div className="app-shell">
      <main className="app-shell__content">
        {/* key = pathname: animasi masuk diulang tiap pindah layar,
            tanpa remount saat hanya query berubah. */}
        <div className="app-route" key={pathname}>
          <Suspense fallback={null}>
            <Outlet />
          </Suspense>
        </div>
      </main>
      <BottomNav items={TAB_ITEMS} className="app-shell__nav" />
    </div>
  )
}
