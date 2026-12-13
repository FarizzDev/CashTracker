import { Suspense } from 'react'
import { Outlet } from 'react-router'
import { useAndroidBack } from '../useAndroidBack'

/**
 * Kerangka layar formulir: tidak ada BottomNav, AppBar kembali dibawa
 * halaman. `useAndroidBack` tetap aktif supaya back Android mundur riwayat.
 */
export function FormLayout() {
  useAndroidBack()

  return (
    <div className="app-shell">
      <main className="app-shell__content">
        <Suspense fallback={null}>
          <Outlet />
        </Suspense>
      </main>
    </div>
  )
}
