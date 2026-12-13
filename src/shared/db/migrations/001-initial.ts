import type { Migration } from '../migrate'

interface SeedCategory {
  id: string
  name: string
  type: 'masuk' | 'keluar'
  icon: string
}

/**
 * 10 kategori bawaan. UUID sengaja stabil (bukan acak) supaya seed deterministik
 * dan mudah dirujuk dari test/fitur lain.
 */
const SEED_CATEGORIES: readonly SeedCategory[] = [
  { id: '10000000-0000-4000-8000-000000000001', name: 'Makan', type: 'keluar', icon: '🍚' },
  { id: '10000000-0000-4000-8000-000000000002', name: 'Transport', type: 'keluar', icon: '🚌' },
  { id: '10000000-0000-4000-8000-000000000003', name: 'Belanja', type: 'keluar', icon: '🛒' },
  { id: '10000000-0000-4000-8000-000000000004', name: 'Tagihan', type: 'keluar', icon: '🧾' },
  { id: '10000000-0000-4000-8000-000000000005', name: 'Hiburan', type: 'keluar', icon: '🎬' },
  { id: '10000000-0000-4000-8000-000000000006', name: 'Kesehatan', type: 'keluar', icon: '💊' },
  { id: '10000000-0000-4000-8000-000000000007', name: 'Lainnya', type: 'keluar', icon: '📦' },
  { id: '20000000-0000-4000-8000-000000000001', name: 'Gaji', type: 'masuk', icon: '💼' },
  { id: '20000000-0000-4000-8000-000000000002', name: 'Bonus', type: 'masuk', icon: '🎁' },
  { id: '20000000-0000-4000-8000-000000000003', name: 'Lainnya', type: 'masuk', icon: '➕' },
]

function quote(value: string): string {
  return `'${value.replace(/'/g, "''")}'`
}

const NOW = `strftime('%Y-%m-%dT%H:%M:%fZ', 'now')`

const SEED_SQL =
  'INSERT INTO categories (id, name, type, icon, is_default, archived, created_at, updated_at) VALUES\n' +
  SEED_CATEGORIES.map(
    (c) =>
      `  (${quote(c.id)}, ${quote(c.name)}, ${quote(c.type)}, ${quote(c.icon)}, 1, 0, ${NOW}, ${NOW})`,
  ).join(',\n') +
  ';'

/**
 * Migration 001: skema awal (categories, transactions, budgets + index) dan
 * seed 10 kategori bawaan. Semua uang disimpan sebagai INTEGER rupiah.
 */
export const MIGRATION_001: Migration = {
  version: 1,
  name: 'initial-schema',
  statements: [
    `CREATE TABLE categories (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      type TEXT NOT NULL CHECK (type IN ('masuk', 'keluar')),
      icon TEXT,
      is_default INTEGER NOT NULL DEFAULT 0 CHECK (is_default IN (0, 1)),
      archived INTEGER NOT NULL DEFAULT 0 CHECK (archived IN (0, 1)),
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );`,
    `CREATE TABLE transactions (
      id TEXT PRIMARY KEY NOT NULL,
      type TEXT NOT NULL CHECK (type IN ('masuk', 'keluar')),
      amount_idr INTEGER NOT NULL CHECK (amount_idr >= 0),
      category_id TEXT REFERENCES categories (id),
      date TEXT NOT NULL CHECK (date GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
      note TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );`,
    `CREATE INDEX idx_transactions_date ON transactions (date);`,
    `CREATE INDEX idx_transactions_category_id ON transactions (category_id);`,
    `CREATE TABLE budgets (
      id TEXT PRIMARY KEY NOT NULL,
      month TEXT NOT NULL CHECK (month GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]'),
      category_id TEXT REFERENCES categories (id),
      amount_idr INTEGER NOT NULL CHECK (amount_idr >= 0),
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      UNIQUE (month, category_id)
    );`,
    SEED_SQL,
  ],
}
