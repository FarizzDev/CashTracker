import {
  lazy,
  Suspense,
  type ComponentType,
  type LazyExoticComponent,
} from 'react'

// Halaman dev hanya ada saat `npm run dev`; dibuang dari build produksi.
const devPages: Record<string, LazyExoticComponent<ComponentType>> | null =
  import.meta.env.DEV
    ? {
        '/dev/tokens': lazy(() => import('../shared/ui/TokensPage')),
        '/dev/components': lazy(() => import('../shared/ui/ComponentsPage')),
      }
    : null

export function App() {
  const DevPage = devPages?.[window.location.pathname]
  if (DevPage) {
    return (
      <Suspense fallback={null}>
        <DevPage />
      </Suspense>
    )
  }

  return (
    <main className="app">
      <h1>Cash Tracker</h1>
    </main>
  )
}
