import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { DbAdapter } from './adapter'
import { openDatabase } from './db'

vi.mock('./db', () => ({ openDatabase: vi.fn() }))

const openMock = vi.mocked(openDatabase)
const fakeDb = { close: vi.fn() } as unknown as DbAdapter

beforeEach(() => {
  vi.clearAllMocks()
  vi.resetModules()
})

describe('getAppDb', () => {
  it('membuka database sekali dan membagikan promise yang sama', async () => {
    openMock.mockResolvedValue(fakeDb)
    const { getAppDb } = await import('./app-db')

    const [a, b] = await Promise.all([getAppDb(), getAppDb()])
    expect(a).toBe(fakeDb)
    expect(b).toBe(fakeDb)
    expect(openMock).toHaveBeenCalledTimes(1)
  })

  it('gagal membuka tidak mengunci: panggilan berikutnya mencoba lagi', async () => {
    openMock
      .mockRejectedValueOnce(new Error('gagal buka'))
      .mockResolvedValue(fakeDb)
    const { getAppDb } = await import('./app-db')

    await expect(getAppDb()).rejects.toThrow('gagal buka')
    await expect(getAppDb()).resolves.toBe(fakeDb)
    expect(openMock).toHaveBeenCalledTimes(2)
  })
})
