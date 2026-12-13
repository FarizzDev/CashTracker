import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { DbAdapter } from '../../shared/db'
import { createSqlJsAdapter, openSqlJsDb } from '../../shared/db'
import { migrate } from '../../shared/db/migrate'
import { MIGRATIONS } from '../../shared/db/migrations'
import { createCategoryRepo } from './categoryRepo'

let db: DbAdapter | null = null
let repo: ReturnType<typeof createCategoryRepo>

beforeEach(async () => {
  const adapter = createSqlJsAdapter(await openSqlJsDb())
  await migrate(adapter, MIGRATIONS)
  db = adapter
  repo = createCategoryRepo(adapter)
})

afterEach(async () => {
  await db?.close()
  db = null
})

describe('list', () => {
  it('returns all non-archived categories by default', async () => {
    const categories = await repo.list()
    expect(categories).toHaveLength(10)
    expect(categories.every((c) => !c.archived)).toBe(true)
  })

  it('filters by type', async () => {
    const keluar = await repo.list({ type: 'keluar' })
    const masuk = await repo.list({ type: 'masuk' })
    expect(keluar).toHaveLength(7)
    expect(masuk).toHaveLength(3)
    expect(keluar.every((c) => c.type === 'keluar')).toBe(true)
  })

  it('hides archived categories unless includeArchived is true', async () => {
    const all = await repo.list({ type: 'keluar' })
    const target = all[0]!
    await repo.archive(target.id)

    const visible = await repo.list({ type: 'keluar' })
    expect(visible.map((c) => c.id)).not.toContain(target.id)

    const withArchived = await repo.list({
      type: 'keluar',
      includeArchived: true,
    })
    expect(withArchived.map((c) => c.id)).toContain(target.id)
  })
})

describe('create', () => {
  it('creates a category with trimmed name', async () => {
    const category = await repo.create({
      type: 'keluar',
      name: '  Kopi  ',
      icon: '☕',
    })
    expect(category.name).toBe('Kopi')
    expect(category.type).toBe('keluar')
    expect(category.icon).toBe('☕')
    expect(category.isDefault).toBe(false)
    expect(category.archived).toBe(false)
    expect(category.id).toMatch(/^[0-9a-f-]{36}$/)
  })

  it('rejects empty name', async () => {
    await expect(
      repo.create({ type: 'keluar', name: '   ' }),
    ).rejects.toThrow(/tidak boleh kosong/)
  })

  it('rejects duplicate name in the same type, case-insensitively', async () => {
    const all = await repo.list({ type: 'keluar' })
    const existing = all[0]!

    await expect(
      repo.create({ type: 'keluar', name: existing.name.toUpperCase() }),
    ).rejects.toThrow(/sudah dipakai/)

    await expect(
      repo.create({ type: 'keluar', name: existing.name.toLowerCase() }),
    ).rejects.toThrow(/sudah dipakai/)
  })

  it('allows the same name for a different type', async () => {
    // 'Lainnya' exists in both types as seed; another shared name should work too.
    const created = await repo.create({ type: 'masuk', name: 'Kopi' })
    expect(created.type).toBe('masuk')
    const createdKeluar = await repo.create({ type: 'keluar', name: 'Kopi' })
    expect(createdKeluar.type).toBe('keluar')
  })

  it('rejects duplicate even against an archived category', async () => {
    const created = await repo.create({ type: 'keluar', name: 'Arsip' })
    await repo.archive(created.id)
    await expect(
      repo.create({ type: 'keluar', name: 'arsip' }),
    ).rejects.toThrow(/sudah dipakai/)
  })
})

describe('update', () => {
  it('updates name and icon', async () => {
    const created = await repo.create({
      type: 'keluar',
      name: 'Lama',
      icon: '🍚',
    })
    const updated = await repo.update(created.id, {
      name: 'Baru',
      icon: '🍜',
    })
    expect(updated.name).toBe('Baru')
    expect(updated.icon).toBe('🍜')
    expect(updated.updatedAt).not.toBe(created.updatedAt)
  })

  it('allows renaming a category to its own name (case change only)', async () => {
    const created = await repo.create({ type: 'keluar', name: 'Kopi' })
    const updated = await repo.update(created.id, { name: 'KOPI' })
    expect(updated.name).toBe('KOPI')
  })

  it('rejects renaming to another existing name in the same type', async () => {
    const a = await repo.create({ type: 'keluar', name: 'Alpha' })
    const b = await repo.create({ type: 'keluar', name: 'Beta' })
    await expect(repo.update(b.id, { name: 'alpha' })).rejects.toThrow(
      /sudah dipakai/,
    )
    // ensure a untouched
    expect((await repo.getById(a.id))?.name).toBe('Alpha')
  })

  it('allows renaming to a name used by a different type', async () => {
    const masukCat = await repo.create({ type: 'masuk', name: 'UnikMasuk' })
    const keluarCat = await repo.create({ type: 'keluar', name: 'UnikKeluar' })
    const renamed = await repo.update(keluarCat.id, { name: 'UnikMasuk' })
    expect(renamed.name).toBe('UnikMasuk')
    expect((await repo.getById(masukCat.id))?.name).toBe('UnikMasuk')
  })

  it('throws for unknown id', async () => {
    await expect(
      repo.update('00000000-0000-0000-0000-000000000000', { name: 'X' }),
    ).rejects.toThrow(/tidak ditemukan/)
  })

  it('can update a default category', async () => {
    const all = await repo.list({ type: 'keluar' })
    const def = all.find((c) => c.isDefault)!
    const updated = await repo.update(def.id, { icon: '✨' })
    expect(updated.icon).toBe('✨')
  })
})

describe('archive / unarchive', () => {
  it('archives and unarchives a category', async () => {
    const created = await repo.create({ type: 'keluar', name: 'Sementara' })

    const archived = await repo.archive(created.id)
    expect(archived.archived).toBe(true)

    const unarchived = await repo.unarchive(created.id)
    expect(unarchived.archived).toBe(false)
  })

  it('is idempotent', async () => {
    const created = await repo.create({ type: 'keluar', name: 'Idem' })
    const a1 = await repo.archive(created.id)
    const a2 = await repo.archive(created.id)
    expect(a1.archived).toBe(true)
    expect(a2.archived).toBe(true)
  })

  it('keeps transactions of an archived category valid', async () => {
    const created = await repo.create({ type: 'keluar', name: 'Dipakai' })
    await db!.run(
      `INSERT INTO transactions (id, type, amount_idr, category_id, date, created_at, updated_at)
       VALUES ('tx-1', 'keluar', 5000, ?, '2026-12-13', 'now', 'now')`,
      [created.id],
    )
    await repo.archive(created.id)

    const rows = await db!.query<{ category_id: string }>(
      "SELECT category_id FROM transactions WHERE id = 'tx-1'",
    )
    expect(rows[0]?.category_id).toBe(created.id)
    expect((await repo.getById(created.id))?.archived).toBe(true)
  })

  it('throws for unknown id', async () => {
    await expect(
      repo.archive('00000000-0000-0000-0000-000000000000'),
    ).rejects.toThrow(/tidak ditemukan/)
  })
})
