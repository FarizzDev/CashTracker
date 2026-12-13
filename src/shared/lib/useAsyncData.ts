import { useCallback, useEffect, useMemo, useState } from 'react'

export interface AsyncData<T> {
  /** Hasil muat terakhir yang berhasil; null sebelum muat pertama selesai. */
  data: T | null
  /** Error muat terakhir; null bila muat terakhir berhasil / sedang jalan. */
  error: Error | null
  loading: boolean
  /** Muat ulang dengan `load` yang sama (mis. sesudah simpan/arsip). */
  reload: () => void
}

/**
 * Pola muat data layar yang seragam: jalankan `load` saat mount dan setiap
 * kali identitasnya berubah, abaikan hasil yang datang terlambat (layar
 * sudah pindah bulan / unmount), sediakan reload manual.
 *
 * Pemanggil membungkus `load` dengan useCallback berisi dependensinya,
 * mis. useCallback(() => repo.listByMonth({ month }), [month]).
 * Data lama tetap tampil selama reload berjalan (loading=true).
 */
export function useAsyncData<T>(load: () => Promise<T>): AsyncData<T> {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState<Error | null>(null)
  const [reloadCount, setReloadCount] = useState(0)
  // Kunci permintaan saat ini; berubah tiap load/reload berubah, jadi
  // `loading` bisa diturunkan tanpa setState sinkron di dalam effect.
  const requestKey = useMemo(() => ({ load, reloadCount }), [load, reloadCount])
  const [settledKey, setSettledKey] = useState<typeof requestKey | null>(null)

  const reload = useCallback(() => setReloadCount((count) => count + 1), [])

  useEffect(() => {
    let cancelled = false
    load().then(
      (result) => {
        if (cancelled) return
        setData(result)
        setError(null)
        setSettledKey(requestKey)
      },
      (cause: unknown) => {
        if (cancelled) return
        setError(cause instanceof Error ? cause : new Error(String(cause)))
        setSettledKey(requestKey)
      },
    )
    return () => {
      cancelled = true
    }
  }, [load, requestKey])

  return { data, error, loading: settledKey !== requestKey, reload }
}
