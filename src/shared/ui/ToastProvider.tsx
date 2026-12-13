import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import {
  DEFAULT_TOAST_DURATION,
  ToastContext,
  type ToastApi,
  type ToastOptions,
} from './toast-context'
import './ui.css'

interface ActiveToast extends ToastOptions {
  id: number
  duration: number
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<ActiveToast | null>(null)
  const nextId = useRef(0)

  const showToast = useCallback((options: ToastOptions) => {
    nextId.current += 1
    setToast({
      ...options,
      id: nextId.current,
      duration: options.duration ?? DEFAULT_TOAST_DURATION,
    })
  }, [])

  const dismissToast = useCallback(() => setToast(null), [])

  // Satu toast aktif: toast baru menggantikan yang lama dan mengulang timer.
  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), toast.duration)
    return () => clearTimeout(timer)
  }, [toast])

  const api = useMemo<ToastApi>(
    () => ({ showToast, dismissToast }),
    [showToast, dismissToast],
  )

  return (
    <ToastContext.Provider value={api}>
      {children}
      {/* Region live selalu ada agar pembaca layar mengumumkan isi baru. */}
      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="ui-toast-region"
      >
        {toast && (
          <div key={toast.id} className="ui-toast">
            <span className="ui-toast__message">{toast.message}</span>
            {toast.actionLabel && (
              <button
                type="button"
                className="ui-toast__action"
                onClick={() => {
                  toast.onAction?.()
                  setToast(null)
                }}
              >
                {toast.actionLabel}
              </button>
            )}
          </div>
        )}
      </div>
    </ToastContext.Provider>
  )
}
