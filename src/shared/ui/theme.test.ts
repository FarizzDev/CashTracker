import { describe, expect, it } from 'vitest'
import designSystem from '../../../docs/design/design-system-v1.md?raw'
import themeCss from './theme.css?raw'

type Tokens = Map<string, string>

const stripComments = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '')

function parseTokens(block: string): Tokens {
  const tokens: Tokens = new Map()
  for (const m of block.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) {
    tokens.set(m[1], m[2].replace(/\s+/g, ' ').trim().toLowerCase())
  }
  return tokens
}

function pick(source: string, pattern: RegExp): Tokens {
  const match = stripComments(source).match(pattern)
  if (!match) throw new Error(`blok tidak ditemukan: ${pattern}`)
  return parseTokens(match[1])
}

const dsLight = pick(designSystem, /:root\s*\{([^}]*)\}/)
const dsDark = pick(designSystem, /:root\[data-theme="dark"\]\s*\{([^}]*)\}/)
const themeLight = pick(themeCss, /:root\s*\{([^}]*)\}/)
const themeDark = pick(
  themeCss,
  /@media\s*\(prefers-color-scheme:\s*dark\)\s*\{\s*:root\s*\{([^}]*)\}/,
)

describe('theme.css vs Design System v1', () => {
  it('membaca token dari DS', () => {
    expect(dsLight.size).toBeGreaterThan(30)
    expect(dsDark.size).toBeGreaterThan(15)
  })

  it.each([...dsLight])('mode terang %s sama dengan DS', (name, value) => {
    expect(themeLight.get(name)).toBe(value)
  })

  it.each([...dsDark])('mode gelap %s sama dengan DS', (name, value) => {
    expect(themeDark.get(name)).toBe(value)
  })

  it('setiap token semantik mode gelap juga punya nilai mode terang', () => {
    for (const name of themeDark.keys()) {
      expect(themeLight.has(name), name).toBe(true)
    }
  })

  it('memakai Plus Jakarta Sans Variable lalu system-ui', () => {
    expect(themeLight.get('--font-sans')).toBe(
      "'plus jakarta sans variable', system-ui, sans-serif",
    )
  })

  it('skala tipografi sesuai DS bagian 3', () => {
    const expected = {
      display: ['32px', '40px', '700'],
      'title-lg': ['24px', '32px', '700'],
      title: ['20px', '28px', '600'],
      'body-lg': ['16px', '24px', '400'],
      body: ['14px', '20px', '400'],
      caption: ['12px', '16px', '400'],
    }
    const weights = new Map([
      ['var(--fw-regular)', '400'],
      ['var(--fw-semibold)', '600'],
      ['var(--fw-bold)', '700'],
    ])
    for (const [key, [size, line, weight]] of Object.entries(expected)) {
      expect(themeLight.get(`--fs-${key}`)).toBe(size)
      expect(themeLight.get(`--lh-${key}`)).toBe(line)
      const w = themeLight.get(`--fw-${key}`)!
      expect(weights.get(w) ?? w).toBe(weight)
    }
  })
})
