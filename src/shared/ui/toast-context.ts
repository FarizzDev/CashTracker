import { createContext, useContext } from 'react'

export interface ToastOptions {
  message: string
  /** Label aksi, mis. "BATALKAN". Aksi hanya tampil bila label diisi. */
  actionLabel?: string
  onAction?: () => void
  /** Lama tampil dalam ms (default 5000). */
  duration?: number
}

export interface ToastApi {
  /** Menampilkan toast. Toast yang sedang tampil digantikan. */
  showToast: (options: ToastOptions) => void
  dismissToast: () => void
}

export const DEFAULT_TOAST_DURATION = 5000

export const ToastContext = createContext<ToastApi | null>(null)

export function useToast(): ToastApi {
  const api = useContext(ToastContext)
  if (!api) throw new Error('useToast harus dipakai di dalam <ToastProvider>')
  return api
}
