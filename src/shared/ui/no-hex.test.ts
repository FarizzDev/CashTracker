import { describe, expect, it } from 'vitest'

const HEX = /#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})\b/

const sources = import.meta.glob(
  ['/src/**/*.{ts,tsx,css}', '!/src/shared/ui/theme.css'],
  { query: '?raw', import: 'default', eager: true },
) as Record<string, string>

describe('kode warna', () => {
  it('tidak ada hex di luar theme.css', () => {
    expect(Object.keys(sources).length).toBeGreaterThan(5)
    const offenders = Object.entries(sources)
      .filter(([, content]) => HEX.test(content))
      .map(([path]) => path)
    expect(offenders).toEqual([])
  })
})
