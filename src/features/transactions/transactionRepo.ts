import type {
  CategoryType,
  DbAdapter,
  DbValue,
  Transaction,
  TransactionRow,
} from '../../shared/db'
import { rowToTransaction } from '../../shared/db'
import { monthRange } from '../../shared/lib/date'
import { newId } from '../../shared/lib/id'

/** Input transaksi baru; id dan timestamp dibuat oleh repo. */
export interface CreateTransactionInput {
  type: CategoryType
  /** Integer rupiah, tidak boleh negatif. */
  amountIdr: number
  /** Format YYYY-MM-DD. */
  date: string
  categoryId?: string | null
  note?: string | null
}

/** Field yang boleh diubah; yang tidak dikirim dibiarkan apa adanya. */
export type UpdateTransactionInput = Partial<CreateTransactionInput>

export interface ListByMonthOptions {
  /** Format YYYY-MM. */
  month: string
  type?: CategoryType
  /** null = hanya transaksi tanpa kategori. */
  categoryId?: string | null
}

export interface MonthSummary {
  income: number
  expense: number
  balance: number
}

export interface TransactionRepo {
  create(input: CreateTransactionInput): Promise<Transaction>
  update(id: string, patch: UpdateTransactionInput): Promise<Transaction>
  /** Hapus permanen; true bila ada baris yang benar-benar terhapus. */
  remove(id: string): Promise<boolean>
  getById(id: string): Promise<Transaction | null>
  /** Kembalikan transaksi yang baru dihapus (undo) dengan id yang sama. */
  restore(tx: Transaction): Promise<Transaction>
  listByMonth(options: ListByMonthOptions): Promise<Transaction[]>
  summaryForMonth(month: string): Promise<MonthSummary>
  /** Transaksi terbaru lintas bulan, urut tanggal desc. */
  latest(n: number): Promise<Transaction[]>
}

const DAYS_IN_MONTH = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/

/**
 * Jam ISO monoton: dua panggilan berurutan selalu menghasilkan timestamp
 * berbeda walau dalam milidetik yang sama, supaya updated_at pasti berubah.
 */
function createClock() {
  let last = 0
  return {
    now(): string {
      const next = Math.max(Date.now(), last + 1)
      last = next
      return new Date(next).toISOString()
    },
    /** Pastikan timestamp berikutnya di atas timestamp yang dipulihkan. */
    observe(iso: string): void {
      const time = Date.parse(iso)
      if (!Number.isNaN(time)) last = Math.max(last, time)
    },
  }
}

function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0
}

function assertType(type: CategoryType): void {
  if (type !== 'masuk' && type !== 'keluar') {
    throw new Error(`Tipe transaksi tidak valid: ${String(type)}`)
  }
}

function assertAmount(amount: number): void {
  if (!Number.isSafeInteger(amount) || amount < 0) {
    throw new Error(`Nominal harus integer rupiah >= 0: ${amount}`)
  }
}

function assertDate(date: string): void {
  const match = DATE_PATTERN.exec(date)
  if (!match) throw new Error(`Tanggal harus berformat YYYY-MM-DD: ${date}`)
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const maxDay =
    month === 2 && isLeapYear(year) ? 29 : (DAYS_IN_MONTH[month - 1] ?? 0)
  if (month < 1 || month > 12 || day < 1 || day > maxDay) {
    throw new Error(`Tanggal tidak valid: ${date}`)
  }
}

function assertCategoryId(id: string): void {
  if (typeof id !== 'string' || id.trim() === '') {
    throw new Error('categoryId tidak boleh kosong')
  }
}

function normalizeNote(note: string | null | undefined): string | null {
  if (note == null) return null
  const trimmed = note.trim()
  return trimmed === '' ? null : trimmed
}

const INSERT_SQL = `INSERT INTO transactions
  (id, type, amount_idr, category_id, date, note, created_at, updated_at)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?)`

/** Repo transaksi di atas adapter database apa pun (perangkat atau sql.js). */
export function createTransactionRepo(db: DbAdapter): TransactionRepo {
  const clock = createClock()

  async function getById(id: string): Promise<Transaction | null> {
    const rows = await db.query<TransactionRow>(
      'SELECT * FROM transactions WHERE id = ?',
      [id],
    )
    return rows[0] ? rowToTransaction(rows[0]) : null
  }

  async function mustGet(id: string): Promise<Transaction> {
    const tx = await getById(id)
    if (!tx) throw new Error(`Transaksi tidak ditemukan: ${id}`)
    return tx
  }

  async function create(input: CreateTransactionInput): Promise<Transaction> {
    assertType(input.type)
    assertAmount(input.amountIdr)
    assertDate(input.date)
    const categoryId = input.categoryId ?? null
    if (categoryId !== null) assertCategoryId(categoryId)

    const id = newId()
    const now = clock.now()
    await db.run(INSERT_SQL, [
      id,
      input.type,
      input.amountIdr,
      categoryId,
      input.date,
      normalizeNote(input.note),
      now,
      now,
    ])
    return mustGet(id)
  }

  async function update(
    id: string,
    patch: UpdateTransactionInput,
  ): Promise<Transaction> {
    const sets: string[] = []
    const params: DbValue[] = []

    if (patch.type !== undefined) {
      assertType(patch.type)
      sets.push('type = ?')
      params.push(patch.type)
    }
    if (patch.amountIdr !== undefined) {
      assertAmount(patch.amountIdr)
      sets.push('amount_idr = ?')
      params.push(patch.amountIdr)
    }
    if (patch.date !== undefined) {
      assertDate(patch.date)
      sets.push('date = ?')
      params.push(patch.date)
    }
    if (patch.categoryId !== undefined) {
      if (patch.categoryId !== null) assertCategoryId(patch.categoryId)
      sets.push('category_id = ?')
      params.push(patch.categoryId)
    }
    if (patch.note !== undefined) {
      sets.push('note = ?')
      params.push(normalizeNote(patch.note))
    }

    if (sets.length === 0) return mustGet(id)

    sets.push('updated_at = ?')
    params.push(clock.now(), id)
    const changed = await db.run(
      `UPDATE transactions SET ${sets.join(', ')} WHERE id = ?`,
      params,
    )
    if (changed === 0) throw new Error(`Transaksi tidak ditemukan: ${id}`)
    return mustGet(id)
  }

  async function remove(id: string): Promise<boolean> {
    const changed = await db.run('DELETE FROM transactions WHERE id = ?', [id])
    return changed > 0
  }

  async function restore(tx: Transaction): Promise<Transaction> {
    assertType(tx.type)
    assertAmount(tx.amountIdr)
    assertDate(tx.date)
    if (tx.categoryId !== null) assertCategoryId(tx.categoryId)
    if (typeof tx.id !== 'string' || tx.id === '') {
      throw new Error('Transaksi tanpa id tidak bisa dipulihkan')
    }
    if (await getById(tx.id)) {
      throw new Error(`Transaksi dengan id ${tx.id} sudah ada`)
    }

    clock.observe(tx.updatedAt)
    await db.run(INSERT_SQL, [
      tx.id,
      tx.type,
      tx.amountIdr,
      tx.categoryId,
      tx.date,
      tx.note,
      tx.createdAt,
      tx.updatedAt,
    ])
    return mustGet(tx.id)
  }

  async function listByMonth(
    options: ListByMonthOptions,
  ): Promise<Transaction[]> {
    const { start, end } = monthRange(options.month)
    const conditions = ['date BETWEEN ? AND ?']
    const params: DbValue[] = [start, end]

    if (options.type !== undefined) {
      assertType(options.type)
      conditions.push('type = ?')
      params.push(options.type)
    }
    if (options.categoryId !== undefined) {
      if (options.categoryId === null) {
        conditions.push('category_id IS NULL')
      } else {
        assertCategoryId(options.categoryId)
        conditions.push('category_id = ?')
        params.push(options.categoryId)
      }
    }

    const rows = await db.query<TransactionRow>(
      `SELECT * FROM transactions
       WHERE ${conditions.join(' AND ')}
       ORDER BY date DESC, created_at DESC, rowid DESC`,
      params,
    )
    return rows.map(rowToTransaction)
  }

  async function summaryForMonth(month: string): Promise<MonthSummary> {
    const { start, end } = monthRange(month)
    const rows = await db.query<{ income: number; expense: number }>(
      `SELECT
         COALESCE(SUM(CASE WHEN type = 'masuk' THEN amount_idr ELSE 0 END), 0)
           AS income,
         COALESCE(SUM(CASE WHEN type = 'keluar' THEN amount_idr ELSE 0 END), 0)
           AS expense
       FROM transactions
       WHERE date BETWEEN ? AND ?`,
      [start, end],
    )
    const income = Number(rows[0]?.income ?? 0)
    const expense = Number(rows[0]?.expense ?? 0)
    return { income, expense, balance: income - expense }
  }

  async function latest(n: number): Promise<Transaction[]> {
    if (!Number.isSafeInteger(n) || n < 0) {
      throw new Error(`Jumlah transaksi terbaru harus integer >= 0: ${n}`)
    }
    const rows = await db.query<TransactionRow>(
      `SELECT * FROM transactions
       ORDER BY date DESC, created_at DESC, rowid DESC
       LIMIT ?`,
      [n],
    )
    return rows.map(rowToTransaction)
  }

  return {
    create,
    update,
    remove,
    getById,
    restore,
    listByMonth,
    summaryForMonth,
    latest,
  }
}
