# shared/db

Modul database Cash Tracker: adapter, migration runner, skema awal.

## Kode di sini

- `adapter.ts` — antarmuka `DbAdapter` (execute/run/query/transaction/close).
- `sqljs-adapter.ts` — implementasi sql.js in-memory (unit test, fallback web).
- `capacitor-adapter.ts` — implementasi @capacitor-community/sqlite (perangkat).
- `migrate.ts` + `migrations/`-`migrations.ts` — runner & daftar migrasi bernomor.
- `migrations/001-initial.ts` — skema awal + seed 10 kategori (T08).
- `mappers.ts` — baris SQLite (snake_case) → entity TS (camelCase).
- `types.ts` — `Category`, `Transaction`, `Budget`, `CategoryType`.

## Pilihan fallback web: sql.js, bukan jeep-sqlite

Di web/dev kita memakai **sql.js in-memory** daripada jeep-sqlite. Alasan:

- jeep-sqlite mensyaratkan web component tambahan plus penyimpanan
  OPFS/IndexedDB dan inisialisasi async khusus; belum sepadan untuk tahap ini.
- sql.js sudah menjadi dependensi untuk unit test, jadi satu mesin SQLite yang
  sama dipakai test dan dev, tanpa perilaku berbeda.
- Konsekuensi: data web-dev **hilang saat reload**. Bila nanti persistensi web
  dibutuhkan, ganti backend dengan jeep-sqlite atau ekspor database sql.js
  (`db.export()`) ke IndexedDB. Kode fitur cukup bicara lewat `DbAdapter`,
  jadi penggantian backend tidak mengubah kode fitur.

## Menambah migrasi

1. Buat `migrations/00X-nama.ts` yang mengekspor `Migration` (`version`, `name`,
   `statements`).
2. Tambahkan ke `MIGRATIONS` di `migrations.ts` (urutan versi harus naik;
   runner menolak urutan yang salah).
3. Runner menjalankan tiap migrasi dalam satu transaksi: gagal = rollback,
   `schema_version` tidak berubah.
