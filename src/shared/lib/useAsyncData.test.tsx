import { act, renderHook, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { useAsyncData } from './useAsyncData'

describe('useAsyncData', () => {
  it('memuat data lalu selesai loading', async () => {
    const load = vi.fn(async () => 42)
    const { result } = renderHook(() => useAsyncData(load))

    expect(result.current.loading).toBe(true)
    expect(result.current.data).toBeNull()

    await waitFor(() => expect(result.current.loading).toBe(false))
    expect(result.current.data).toBe(42)
    expect(result.current.error).toBeNull()
  })

  it('menyimpan error sebagai Error', async () => {
    const load = vi.fn(async () => {
      throw new Error('db rusak')
    })
    const { result } = renderHook(() => useAsyncData(load))

    await waitFor(() => expect(result.current.loading).toBe(false))
    expect(result.current.data).toBeNull()
    expect(result.current.error?.message).toBe('db rusak')
  })

  it('reload memuat ulang dan data lama tetap tampil selama jalan', async () => {
    let value = 1
    const load = vi.fn(async () => value)
    const { result } = renderHook(() => useAsyncData(load))
    await waitFor(() => expect(result.current.data).toBe(1))

    value = 2
    act(() => result.current.reload())
    expect(result.current.data).toBe(1)

    await waitFor(() => expect(result.current.data).toBe(2))
    expect(load).toHaveBeenCalledTimes(2)
  })
})
