import { useEffect, useRef, type KeyboardEvent, type RefObject } from 'react'
import { App } from '@capacitor/app'

const FOCUSABLE = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',')

function focusable(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
    (el) => !el.hidden && el.getAttribute('aria-hidden') !== 'true',
  )
}

/**
 * Pindahkan fokus ke elemen pertama di dalam overlay saat dibuka, dan
 * kembalikan ke pemicu semula saat ditutup.
 */
export function useFocusTrap(
  containerRef: RefObject<HTMLElement | null>,
  active: boolean,
) {
  useEffect(() => {
    if (!active) return
    const container = containerRef.current
    if (!container) return
    const previous =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null
    const first = focusable(container)[0] ?? container
    first.focus()
    return () => previous?.focus()
  }, [containerRef, active])
}

/** Putar fokus Tab / Shift+Tab di dalam overlay. */
export function trapTabKey(event: KeyboardEvent<HTMLElement>) {
  if (event.key !== 'Tab') return
  const container = event.currentTarget
  const items = focusable(container)
  if (items.length === 0) {
    event.preventDefault()
    return
  }
  const first = items[0]
  const last = items[items.length - 1]
  const current = document.activeElement
  if (event.shiftKey && (current === first || current === container)) {
    event.preventDefault()
    last.focus()
  } else if (!event.shiftKey && current === last) {
    event.preventDefault()
    first.focus()
  }
}

/*
 * Satu listener backButton untuk semua overlay: hanya overlay paling atas
 * yang ditutup, sehingga back menutup sheet/dialog sebelum navigasi.
 */
const backStack: Array<() => void> = []
let backHandle: Promise<{ remove: () => void }> | null = null

export function useAndroidBack(active: boolean, onBack: () => void) {
  const handler = useRef(onBack)
  useEffect(() => {
    handler.current = onBack
  })

  useEffect(() => {
    if (!active) return
    const close = () => handler.current()
    backStack.push(close)
    if (!backHandle) {
      backHandle = App.addListener('backButton', () => {
        backStack[backStack.length - 1]?.()
      })
    }
    return () => {
      const index = backStack.indexOf(close)
      if (index >= 0) backStack.splice(index, 1)
      if (backStack.length === 0 && backHandle) {
        void backHandle.then((handle) => handle.remove())
        backHandle = null
      }
    }
  }, [active])
}

/* Kunci scroll latar selama overlay terbuka (bisa bertumpuk). */
let scrollLocks = 0

export function useScrollLock(active: boolean) {
  useEffect(() => {
    if (!active) return
    scrollLocks++
    document.body.style.overflow = 'hidden'
    return () => {
      scrollLocks--
      if (scrollLocks === 0) document.body.style.overflow = ''
    }
  }, [active])
}
