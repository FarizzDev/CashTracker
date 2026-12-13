import { useEffect, useState, type CSSProperties } from 'react'
import { DevNav } from './DevNav'

const RAW_SCALES = [
  {
    name: 'Teal',
    tokens: ['--teal-50', '--teal-700', '--teal-800'],
  },
  {
    name: 'Rose',
    tokens: ['--rose-50', '--rose-700', '--rose-800'],
  },
  {
    name: 'Netral',
    tokens: ['--n-900', '--n-600', '--n-500', '--n-200', '--n-50', '--n-0'],
  },
]

const SEMANTIC_COLORS = [
  '--c-primary',
  '--c-primary-press',
  '--c-primary-tint',
  '--c-expense',
  '--c-expense-press',
  '--c-expense-tint',
  '--c-income',
  '--c-bg',
  '--c-surface',
  '--c-text',
  '--c-text-2',
  '--c-border-ui',
  '--c-divider',
  '--c-track',
  '--c-focus',
  '--c-on-primary',
  '--c-on-expense',
  '--c-on-ptint',
  '--c-on-etint',
]

const SPACING = [
  '--s1',
  '--s2',
  '--s3',
  '--s4',
  '--s5',
  '--s6',
  '--s8',
  '--s12',
]
const RADIUS = ['--r-sm', '--r-md', '--r-lg', '--r-full']

const TYPE_SCALE = [
  { key: 'display', label: 'display', sample: 'Rp 3.250.000' },
  { key: 'title-lg', label: 'title-lg', sample: 'Judul layar' },
  { key: 'title', label: 'title', sample: 'Judul bagian' },
  { key: 'body-lg', label: 'body-lg', sample: 'Makan siang · nama transaksi' },
  { key: 'body', label: 'body', sample: 'Label field dan info sekunder' },
  { key: 'caption', label: 'caption', sample: '12 Des · hint · badge' },
]

const PAIRS: { label: string; fg: string; bg: string }[] = [
  { label: 'text / surface', fg: '--c-text', bg: '--c-surface' },
  { label: 'text-2 / surface', fg: '--c-text-2', bg: '--c-surface' },
  { label: 'income / surface', fg: '--c-income', bg: '--c-surface' },
  { label: 'expense / surface', fg: '--c-expense', bg: '--c-surface' },
  { label: 'on-primary / primary', fg: '--c-on-primary', bg: '--c-primary' },
  { label: 'on-expense / expense', fg: '--c-on-expense', bg: '--c-expense' },
  {
    label: 'on-ptint / primary-tint',
    fg: '--c-on-ptint',
    bg: '--c-primary-tint',
  },
  {
    label: 'on-etint / expense-tint',
    fg: '--c-on-etint',
    bg: '--c-expense-tint',
  },
]

const DARK_QUERY = '(prefers-color-scheme: dark)'

function cssValue(token: string) {
  return getComputedStyle(document.documentElement)
    .getPropertyValue(token)
    .trim()
}

function useSystemDark() {
  const [dark, setDark] = useState(
    () => window.matchMedia?.(DARK_QUERY).matches ?? false,
  )
  useEffect(() => {
    const mq = window.matchMedia?.(DARK_QUERY)
    if (!mq) return
    const onChange = () => setDark(mq.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])
  return dark
}

const styles: Record<string, CSSProperties> = {
  page: {
    minHeight: '100vh',
    padding: 'var(--s4)',
    paddingBottom: 'var(--s12)',
    background: 'var(--c-bg)',
    color: 'var(--c-text)',
  },
  h1: {
    margin: 0,
    fontSize: 'var(--fs-title-lg)',
    lineHeight: 'var(--lh-title-lg)',
    fontWeight: 'var(--fw-title-lg)',
  },
  h2: {
    margin: 'var(--s6) 0 var(--s2)',
    fontSize: 'var(--fs-title)',
    lineHeight: 'var(--lh-title)',
    fontWeight: 'var(--fw-title)',
  },
  note: {
    margin: 'var(--s1) 0 0',
    color: 'var(--c-text-2)',
    fontSize: 'var(--fs-body)',
    lineHeight: 'var(--lh-body)',
  },
  card: {
    background: 'var(--c-surface)',
    border: '1px solid var(--c-divider)',
    borderRadius: 'var(--r-lg)',
    padding: 'var(--s3)',
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))',
    gap: 'var(--s2)',
  },
  swatch: {
    height: 'var(--s12)',
    borderRadius: 'var(--r-sm)',
    border: '1px solid var(--c-border-ui)',
  },
  caption: {
    marginTop: 'var(--s1)',
    fontSize: 'var(--fs-caption)',
    lineHeight: 'var(--lh-caption)',
    color: 'var(--c-text-2)',
    wordBreak: 'break-all',
  },
  tokenName: {
    fontSize: 'var(--fs-caption)',
    lineHeight: 'var(--lh-caption)',
    fontWeight: 'var(--fw-semibold)',
    color: 'var(--c-text)',
  },
}

function Swatch({ token }: { token: string }) {
  return (
    <div data-testid="swatch">
      <div style={{ ...styles.swatch, background: `var(${token})` }} />
      <div style={styles.tokenName}>{token}</div>
      <div style={styles.caption}>{cssValue(token) || '—'}</div>
    </div>
  )
}

export default function TokensPage() {
  const dark = useSystemDark()

  return (
    <main style={styles.page} data-theme-mode={dark ? 'gelap' : 'terang'}>
      <DevNav />
      <h1 style={styles.h1}>Design tokens</h1>
      <p style={styles.note}>
        Tema aktif: <strong>{dark ? 'Gelap' : 'Terang'}</strong> (mengikuti
        pengaturan sistem). Halaman ini hanya ada di mode dev.
      </p>

      <h2 style={styles.h2}>Skala warna</h2>
      {RAW_SCALES.map((scale) => (
        <section key={scale.name} style={{ marginBottom: 'var(--s3)' }}>
          <div style={styles.tokenName}>{scale.name}</div>
          <div style={styles.grid}>
            {scale.tokens.map((t) => (
              <Swatch key={t} token={t} />
            ))}
          </div>
        </section>
      ))}
      <p style={styles.note}>
        Skala adalah nilai mode terang; komponen memakai token semantik di
        bawah.
      </p>

      <h2 style={styles.h2}>Token semantik (--c-*)</h2>
      <div style={styles.grid}>
        {SEMANTIC_COLORS.map((t) => (
          <Swatch key={t} token={t} />
        ))}
      </div>

      <h2 style={styles.h2}>Pasangan teks / latar</h2>
      <div style={styles.grid}>
        {PAIRS.map((p) => (
          <div
            key={p.label}
            style={{
              background: `var(${p.bg})`,
              color: `var(${p.fg})`,
              border: '1px solid var(--c-border-ui)',
              borderRadius: 'var(--r-md)',
              padding: 'var(--s3)',
              minHeight: 'var(--touch-min)',
              fontSize: 'var(--fs-body)',
              lineHeight: 'var(--lh-body)',
              fontWeight: 'var(--fw-medium)',
            }}
          >
            Aa {p.label}
          </div>
        ))}
      </div>

      <h2 style={styles.h2}>Tipografi</h2>
      <div style={styles.card}>
        {TYPE_SCALE.map((t) => (
          <div
            key={t.key}
            style={{
              padding: 'var(--s2) 0',
              borderBottom: '1px solid var(--c-divider)',
            }}
          >
            <div
              className="tabular-nums"
              style={{
                fontSize: `var(--fs-${t.key})`,
                lineHeight: `var(--lh-${t.key})`,
                fontWeight: `var(--fw-${t.key})`,
              }}
            >
              {t.sample}
            </div>
            <div style={styles.caption}>
              {t.label} · {cssValue(`--fs-${t.key}`) || '—'} /{' '}
              {cssValue(`--lh-${t.key}`) || '—'} ·{' '}
              {cssValue(`--fw-${t.key}`) || '—'}
            </div>
          </div>
        ))}
        <div style={{ ...styles.caption, marginTop: 'var(--s2)' }}>
          Font: {cssValue('--font-sans') || '—'}
        </div>
      </div>

      <h2 style={styles.h2}>Spacing</h2>
      <div style={styles.card}>
        {SPACING.map((t) => (
          <div
            key={t}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 'var(--s3)',
              padding: 'var(--s1) 0',
            }}
          >
            <span style={{ ...styles.tokenName, width: 'var(--s12)' }}>
              {t.replace('--', '')}
            </span>
            <span
              style={{
                display: 'block',
                width: `var(${t})`,
                height: 'var(--s3)',
                background: 'var(--c-primary)',
                borderRadius: 'var(--r-sm)',
              }}
            />
            <span style={styles.caption}>{cssValue(t) || '—'}</span>
          </div>
        ))}
      </div>

      <h2 style={styles.h2}>Radius</h2>
      <div style={styles.grid}>
        {RADIUS.map((t) => (
          <div key={t}>
            <div
              style={{
                height: 'var(--s12)',
                background: 'var(--c-primary-tint)',
                border: '2px solid var(--c-primary)',
                borderRadius: `var(${t})`,
              }}
            />
            <div style={styles.tokenName}>{t}</div>
            <div style={styles.caption}>{cssValue(t) || '—'}</div>
          </div>
        ))}
      </div>
    </main>
  )
}
