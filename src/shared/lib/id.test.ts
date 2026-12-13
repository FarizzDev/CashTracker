import { afterEach, describe, expect, it, vi } from 'vitest'
import { newId } from './id'

const UUID_V4 =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/

describe('newId', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('menghasilkan UUID v4', () => {
    expect(newId()).toMatch(UUID_V4)
  })

  it('unik antar 1000 pemanggilan', () => {
    const ids = new Set(Array.from({ length: 1000 }, () => newId()))
    expect(ids.size).toBe(1000)
  })

  it('fallback tanpa crypto.randomUUID tetap UUID v4', () => {
    vi.stubGlobal('crypto', {
      getRandomValues: (bytes: Uint8Array) => {
        for (let i = 0; i < bytes.length; i++) bytes[i] = i
        return bytes
      },
    })
    expect(newId()).toBe('00010203-0405-4607-8809-0a0b0c0d0e0f')
  })

  it('fallback tanpa crypto sama sekali tetap UUID v4', () => {
    vi.stubGlobal('crypto', undefined)
    expect(newId()).toMatch(UUID_V4)
  })
})
