import { useEffect, useRef } from 'react'

const EVENT_NAME = 'cashtracker:transactions-changed'

/** Beri tahu layar lain bahwa data transaksi berubah (mis. sesudah undo hapus). */
export function notifyTransactionsChanged(): void {
  window.dispatchEvent(new Event(EVENT_NAME))
}

/**
 * Jalankan `onChange` setiap ada perubahan transaksi dari layar lain.
 * Handler terbaru selalu dipakai tanpa memasang ulang listener.
 */
export function useTransactionsChanged(onChange: () => void): void {
  const handler = useRef(onChange)

  useEffect(() => {
    handler.current = onChange
  }, [onChange])

  useEffect(() => {
    const listener = () => handler.current()
    window.addEventListener(EVENT_NAME, listener)
    return () => window.removeEventListener(EVENT_NAME, listener)
  }, [])
}
