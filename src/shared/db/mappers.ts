import type { Budget, Category, CategoryType, Transaction } from './types'

/** Bentuk baris mentah dari tabel categories. */
export interface CategoryRow {
  id: string
  name: string
  type: string
  icon: string | null
  is_default: number
  archived: number
  created_at: string
  updated_at: string
}

/** Bentuk baris mentah dari tabel transactions. */
export interface TransactionRow {
  id: string
  type: string
  amount_idr: number
  category_id: string | null
  date: string
  note: string | null
  created_at: string
  updated_at: string
}

/** Bentuk baris mentah dari tabel budgets. */
export interface BudgetRow {
  id: string
  month: string
  category_id: string | null
  amount_idr: number
  created_at: string
  updated_at: string
}

function toType(value: string): CategoryType {
  return value === 'masuk' ? 'masuk' : 'keluar'
}

function toBool(value: number): boolean {
  return value === 1
}

export function rowToCategory(row: CategoryRow): Category {
  return {
    id: row.id,
    name: row.name,
    type: toType(row.type),
    icon: row.icon,
    isDefault: toBool(row.is_default),
    archived: toBool(row.archived),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

export function rowToTransaction(row: TransactionRow): Transaction {
  return {
    id: row.id,
    type: toType(row.type),
    amountIdr: row.amount_idr,
    categoryId: row.category_id,
    date: row.date,
    note: row.note,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

export function rowToBudget(row: BudgetRow): Budget {
  return {
    id: row.id,
    month: row.month,
    categoryId: row.category_id,
    amountIdr: row.amount_idr,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}
