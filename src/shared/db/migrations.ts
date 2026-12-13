import type { Migration } from './migrate'
import { MIGRATION_001 } from './migrations/001-initial'

/**
 * Daftar migrasi terurut naik. Tambahkan migrasi berikutnya di akhir array ini.
 */
export const MIGRATIONS: readonly Migration[] = [MIGRATION_001]
