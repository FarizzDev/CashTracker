export type { DbAdapter, DbParams, DbValue } from './adapter'
export { getAppDb } from './app-db'
export {
  createCapacitorAdapter,
  openCapacitorConnection,
} from './capacitor-adapter'
export { openDatabase, type DbBackend, type OpenDatabaseOptions } from './db'
export {
  rowToBudget,
  rowToCategory,
  rowToTransaction,
  type BudgetRow,
  type CategoryRow,
  type TransactionRow,
} from './mappers'
export { migrate, type Migration } from './migrate'
export { MIGRATIONS } from './migrations'
export { MIGRATION_001 } from './migrations/001-initial'
export { createSqlJsAdapter, loadSqlJs, openSqlJsDb } from './sqljs-adapter'
export type { Budget, Category, CategoryType, Transaction } from './types'
export { newUuid } from './uuid'
