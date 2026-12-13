const LINKS = [
  { href: '/dev/tokens', label: 'Tokens' },
  { href: '/dev/components', label: 'Komponen' },
]

/** Navigasi antar halaman dev (hanya dipakai di mode dev). */
export function DevNav() {
  return (
    <nav
      aria-label="Halaman dev"
      style={{ display: 'flex', gap: 'var(--s4)', marginBottom: 'var(--s2)' }}
    >
      {LINKS.map((l) => (
        <a
          key={l.href}
          href={l.href}
          aria-current={
            window.location.pathname === l.href ? 'page' : undefined
          }
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            minHeight: 'var(--touch-min)',
            color: 'var(--c-primary)',
            fontSize: 'var(--fs-body)',
            fontWeight: 'var(--fw-semibold)',
          }}
        >
          {l.label}
        </a>
      ))}
    </nav>
  )
}
