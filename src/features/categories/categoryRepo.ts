import type {
  Category,
  CategoryRow,
  CategoryType,
  DbAdapter,
  DbValue,
} from '../../shared/db'
import { rowToCategory } from '../../shared/db'
import { newId } from '../../shared/lib/id'

/** Input kategori baru; id dan timestamp dibuat oleh repo. */
export interface CreateCategoryInput {
  type: CategoryType
  name: string
  icon?: string | null
}

/** Field yang boleh diubah; tipe kategori tidak bisa diubah. */
export type UpdateCategoryInput = Partial<
  Pick<CreateCategoryInput, 'name' | 'icon'>
>

export interface ListCategoriesOptions {
  type?: CategoryType
  /** Ikut sertakan kategori yang diarsipkan; default false. */
  includeArchived?: boolean
}

export interface CategoryRepo {
  list(options?: ListCategoriesOptions): Promise<Category[]>
  getById(id: string): Promise<Category | null>
  /**
   * Buat kategori baru. Nama di-trim dan wajib unik per tipe tanpa membedakan
   * huruf besar/kecil, termasuk terhadap kategori yang sudah diarsipkan.
   */
  create(input: CreateCategoryInput): Promise<Category>
  /** Ubah nama dan/atau ikon. Nama tetap unik per tipe. */
  update(id: string, patch: UpdateCategoryInput): Promise<Category>
  /** Arsipkan (bukan hapus); transaksi lama tetap valid. Idempoten. */
  archive(id: string): Promise<Category>
  unarchive(id: string): Promise<Category>
}

/** Jam ISO monoton supaya updated_at pasti berubah di panggilan berikutnya. */
function createClock() {
  let last = 0
  return {
    now(): string {
      const next = Math.max(Date.now(), last + 1)
      last = next
      return new Date(next).toISOString()
    },
  }
}

function assertType(type: CategoryType): void {
  if (type !== 'masuk' && type !== 'keluar') {
    throw new Error(`Tipe kategori tidak valid: ${String(type)}`)
  }
}

function normalizeName(name: string): string {
  if (typeof name !== 'string') {
    throw new Error(`Nama kategori harus teks: ${String(name)}`)
  }
  const trimmed = name.trim()
  if (trimmed === '') throw new Error('Nama kategori tidak boleh kosong')
  return trimmed
}

function normalizeIcon(icon: string | null | undefined): string | null {
  if (icon == null) return null
  const trimmed = icon.trim()
  return trimmed === '' ? null : trimmed
}

/** Repo kategori di atas adapter database apa pun (perangkat atau sql.js). */
export function createCategoryRepo(db: DbAdapter): CategoryRepo {
  const clock = createClock()

  async function getById(id: string): Promise<Category | null> {
    const rows = await db.query<CategoryRow>(
      'SELECT * FROM categories WHERE id = ?',
      [id],
    )
    return rows[0] ? rowToCategory(rows[0]) : null
  }

  async function mustGet(id: string): Promise<Category> {
    const category = await getById(id)
    if (!category) throw new Error(`Kategori tidak ditemukan: ${id}`)
    return category
  }

  async function assertNameAvailable(
    type: CategoryType,
    name: string,
    exceptId?: string,
  ): Promise<void> {
    const params: DbValue[] = [type, name]
    let sql =
      'SELECT id FROM categories WHERE type = ? AND name = ? COLLATE NOCASE'
    if (exceptId !== undefined) {
      sql += ' AND id != ?'
      params.push(exceptId)
    }
    const rows = await db.query<{ id: string }>(sql, params)
    if (rows.length > 0) {
      throw new Error(
        `Nama kategori sudah dipakai untuk tipe ${type}: ${name}`,
      )
    }
  }

  async function list(
    options: ListCategoriesOptions = {},
  ): Promise<Category[]> {
    const conditions: string[] = []
    const params: DbValue[] = []

    if (options.type !== undefined) {
      assertType(options.type)
      conditions.push('type = ?')
      params.push(options.type)
    }
    if (!options.includeArchived) conditions.push('archived = 0')

    const where =
      conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : ''
    const rows = await db.query<CategoryRow>(
      `SELECT * FROM categories ${where}
       ORDER BY type, name COLLATE NOCASE, created_at`,
      params,
    )
    return rows.map(rowToCategory)
  }

  async function create(input: CreateCategoryInput): Promise<Category> {
    assertType(input.type)
    const name = normalizeName(input.name)
    await assertNameAvailable(input.type, name)

    const id = newId()
    const now = clock.now()
    await db.run(
      `INSERT INTO categories
        (id, name, type, icon, is_default, archived, created_at, updated_at)
       VALUES (?, ?, ?, ?, 0, 0, ?, ?)`,
      [id, name, input.type, normalizeIcon(input.icon), now, now],
    )
    return mustGet(id)
  }

  async function update(
    id: string,
    patch: UpdateCategoryInput,
  ): Promise<Category> {
    const current = await mustGet(id)
    const sets: string[] = []
    const params: DbValue[] = []

    if (patch.name !== undefined) {
      const name = normalizeName(patch.name)
      if (name !== current.name) {
        await assertNameAvailable(current.type, name, id)
        sets.push('name = ?')
        params.push(name)
      }
    }
    if (patch.icon !== undefined) {
      const icon = normalizeIcon(patch.icon)
      if (icon !== current.icon) {
        sets.push('icon = ?')
        params.push(icon)
      }
    }

    if (sets.length === 0) return current

    sets.push('updated_at = ?')
    params.push(clock.now(), id)
    await db.run(`UPDATE categories SET ${sets.join(', ')} WHERE id = ?`, params)
    return mustGet(id)
  }

  async function setArchived(id: string, archived: boolean): Promise<Category> {
    const current = await mustGet(id)
    if (current.archived === archived) return current

    await db.run(
      'UPDATE categories SET archived = ?, updated_at = ? WHERE id = ?',
      [archived ? 1 : 0, clock.now(), id],
    )
    return mustGet(id)
  }

  return {
    list,
    getById,
    create,
    update,
    archive: (id) => setArchived(id, true),
    unarchive: (id) => setArchived(id, false),
  }
}
