import { useEffect, useRef } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { App } from '@capacitor/app'

/** Rute akar tiap tab: tombol back di sini keluar/minimize, bukan mundur. */
export const TAB_ROOT_PATHS = ['/', '/transaksi', '/anggaran', '/grafik']

/**
 * Tombol back Android: mundur satu langkah riwayat di halaman turunan,
 * dan di rute akar tab menyerahkan ke perilaku default (minimize lalu exit).
 * Di web listener tidak pernah dipanggil; plugin-nya tetap aman dipasang.
 */
export function useAndroidBack() {
  const navigate = useNavigate()
  const location = useLocation()
  const pathRef = useRef(location.pathname)

  useEffect(() => {
    pathRef.current = location.pathname
  }, [location.pathname])

  useEffect(() => {
    let disposed = false
    let handle: { remove: () => void } | undefined

    void App.addListener('backButton', () => {
      if (TAB_ROOT_PATHS.includes(pathRef.current)) {
        void App.minimizeApp().catch(() => App.exitApp().catch(() => {}))
      } else {
        void navigate(-1)
      }
    }).then((listener) => {
      if (disposed) void listener.remove()
      else handle = listener
    })

    return () => {
      disposed = true
      void handle?.remove()
    }
  }, [navigate])
}
