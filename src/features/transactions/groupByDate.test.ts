import { describe, expect, it } from 'vitest'
import type { CategoryType, Transaction } from '../../shared/db'
import { groupByDate } from './groupByDate'

function tx(
  id: string,
  date: string,
  type: CategoryType = 'keluar',
): Transaction {
  return {
    id,
    type,
    amountIdr: 1000,
    categoryId: null,
    date,
    note: null,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  }
}

describe('groupByDate', () => {
  it('mengelompokkan per tanggal dan mempertahankan urutan item', () => {
    const groups = groupByDate([
      tx('a', '2026-12-12'),
      tx('b', '2026-12-13'),
      tx('c', '2026-12-13'),
    ])

    expect(groups).toEqual([
      { date: '2026-12-12', items: [expect.objectContaining({ id: 'a' })] },
      {
        date: '2026-12-13',
        items: [
          expect.objectContaining({ id: 'b' }),
          expect.objectContaining({ id: 'c' }),
        ],
      },
    ])
  })

  it('menggabungkan tanggal sama yang tidak berurutan jadi satu grup', () => {
    const groups = groupByDate([
      tx('a', '2026-12-12'),
      tx('b', '2026-12-14'),
      tx('c', '2026-12-12'),
    ])

    expect(groups.map((g) => g.date)).toEqual(['2026-12-12', '2026-12-14'])
    expect(groups[0].items.map((t) => t.id)).toEqual(['a', 'c'])
  })

  it('mengembalikan array kosong untuk input kosong', () => {
    expect(groupByDate([])).toEqual([])
  })
})
