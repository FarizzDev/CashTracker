import { Suspense } from 'react'
import { Outlet, useLocation } from 'react-router'
import { useAndroidBack } from '../useAndroidBack'

/**
 * Kerangka layar formulir: tidak ada BottomNav, AppBar kembali dibawa
 * halaman. `useAndroidBack` tetap aktif supaya back Android mundur riwayat.
 */
export function FormLayout() {
  useAndroidBack()
  const { pathname } = useLocation()

  return (
    <div className="app-shell">
      <main className="app-shell__content">
        <div className="app-route" key={pathname}>
          <Suspense fallback={null}>
            <Outlet />
          </Suspense>
        </div>
      </main>
    </div>
  )
}
