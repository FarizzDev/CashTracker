# Cash Tracker v1 – Desain UI

Mengacu pada PRD v1 dan Design System v1. Android, mobile first (acuan 360 dp), terang dan gelap.

## Cara membaca

- **FEAT-xx** adalah kode fitur. Halaman di dalamnya diberi kode **FEAT-xx.n** (contoh: FEAT-01.3).
- Komponen yang ditulis dengan `kode-seperti-ini` sudah ada di Design System (DS).
- **CMP-xx** adalah komponen baru yang belum ada di DS dan perlu ditambahkan (daftar lengkap di bagian akhir).
- Semua warna dan spasi memakai token DS. Target sentuh minimal 48 dp.

## Peta fitur dan halaman

- **FEAT-00 Kerangka aplikasi:** navigasi, pengaturan, pengantar.
- **FEAT-01 Catat transaksi:** Beranda, Daftar Transaksi, Form Transaksi, Hapus.
- **FEAT-02 Kategori kustom:** Kelola Kategori, Form Kategori, Arsipkan.
- **FEAT-03 Anggaran bulanan:** Daftar Anggaran, Form Anggaran, Peringatan.
- **FEAT-04 Grafik ringkasan:** Ringkasan Bulan, Transaksi per Kategori.

**Navigasi utama** memakai `nav` (bawah) dengan 4 tab: Beranda, Transaksi, Anggaran, Grafik. Pengaturan dibuka dari ikon di app bar Beranda.

## FEAT-00 Kerangka aplikasi

Tujuan: struktur yang sama di semua layar, dan peringatan jujur bahwa data hanya di perangkat.

**FEAT-00.1 Pengantar (sekali, saat pertama dibuka)**

- Satu layar: judul, 2 kalimat tentang data lokal dan risikonya, `btn-primary` "Mulai".
- Memakai `alert` info: "Data hanya tersimpan di HP ini."
- Tidak ada pendaftaran atau login.

**FEAT-00.2 Pengaturan**

- App bar (CMP-01) dengan tombol kembali.
- Daftar: Kelola kategori (ke FEAT-02.1), Tentang aplikasi, Peringatan data lokal.
- Memakai `card` sebagai grup daftar.

**Aturan umum**

- Layar tab punya app bar (CMP-01) di atas dan `nav` di bawah.
- Layar form tidak menampilkan `nav`, tombol aksi utama menempel di bawah.
- Setiap daftar punya empty state (CMP-06) dan loading skeleton sederhana (blok abu `track`).

## FEAT-01 Catat transaksi

Tujuan: mencatat satu transaksi dalam ≤ 10 detik dan ≤ 4 ketukan.

**FEAT-01.1 Beranda**

- App bar: judul bulan ini, ikon pengaturan.
- `sum`: Saldo bulan ini, Masuk, Keluar.
- `alert` bad bila ada anggaran terlewati (ketuk ke FEAT-03.1).
- Bagian "Terbaru": 5 `tx` (item transaksi) dalam `card`, tombol `btn-text` "Lihat semua".
- `fab` + untuk tambah transaksi (ke FEAT-01.3).
- Kosong: CMP-06 dengan `btn-primary` "Catat transaksi pertama".

**FEAT-01.2 Daftar Transaksi**

- App bar + pemilih bulan (CMP-02).
- Baris `chip`: Semua, Masuk, Keluar, lalu chip kategori (geser horizontal).
- Daftar dikelompokkan per tanggal dengan header grup (CMP-07), isi `tx`.
- Ketuk item untuk membuka FEAT-01.3 mode ubah.
- `fab` + tetap ada. Kosong: CMP-06 "Belum ada transaksi bulan ini".

**FEAT-01.3 Form Transaksi (tambah dan ubah)**

- App bar: "Catat transaksi" atau "Ubah transaksi"; mode ubah menambahkan aksi hapus.
- `seg` tipe: Pengeluaran (default) | Pemasukan.
- `field amount` Nominal (keypad angka, otomatis fokus, format ribuan, tanpa desimal).
- Pilihan kategori: baris `chip` (kategori terbaru dipakai di depan), chip "Semua" membuka CMP-04, chip "+ Baru" ke FEAT-02.3.
- `field` Tanggal (default hari ini, ketuk membuka CMP-03).
- `field` Catatan (opsional).
- `btn-primary btn-block` "Simpan" menempel di bawah.
- Validasi: nominal > 0 dan kategori wajib; pesan lewat `field err`.
- Setelah simpan: kembali ke layar asal, `toast` "Transaksi disimpan". Bila melewati anggaran, lihat FEAT-03.3.
- Alur tercepat: `fab` (1) → ketik nominal → pilih kategori (2) → Simpan (3).

**FEAT-01.4 Hapus transaksi**

- Dialog konfirmasi (CMP-05): `btn-danger` "Hapus", `btn-secondary` "Batal".
- Sesudah hapus: `toast` "Transaksi dihapus" dengan aksi BATALKAN (aktif beberapa detik).

## FEAT-02 Kategori kustom

Tujuan: kategori bisa disesuaikan tanpa merusak transaksi lama.

Kategori bawaan (usulan). Keluar: Makan, Transport, Belanja, Tagihan, Hiburan, Kesehatan, Lainnya. Masuk: Gaji, Bonus, Lainnya.

**FEAT-02.1 Kelola Kategori**

- App bar dengan tombol kembali.
- `seg`: Keluar | Masuk.
- Daftar item kategori (CMP-09): ikon, nama, `badge` "Bawaan" atau "Diarsipkan".
- `chip` "Tampilkan arsip" sebagai filter.
- `btn-secondary btn-block` "+ Tambah kategori".

**FEAT-02.2 Form Kategori (tambah dan ubah)**

- Bottom sheet (CMP-04).
- `field` Nama (wajib, unik per tipe; error lewat `field err`).
- `seg` tipe (hanya saat tambah).
- Pemilih ikon (CMP-08), ikon terpilih memakai gaya `chip on`.
- `btn-primary` "Simpan", `btn-text` "Batal".
- Mode ubah: tombol `btn-secondary` "Arsipkan" (atau "Aktifkan lagi" bila sudah diarsipkan).

**FEAT-02.3 Tambah cepat dari Form Transaksi**

- Chip "+ Baru" membuka sheet FEAT-02.2 versi singkat (nama dan ikon; tipe mengikuti form).
- Setelah simpan, kategori baru langsung terpilih.

**FEAT-02.4 Arsipkan kategori**

- Dialog (CMP-05): "Transaksi lama tetap tersimpan. Kategori ini tidak muncul lagi di pilihan baru."
- `btn-primary` "Arsipkan", `btn-secondary` "Batal". Kategori tidak bisa dihapus permanen di v1.

## FEAT-03 Anggaran bulanan

Tujuan: tahu sisa jatah sebelum terlambat.

**FEAT-03.1 Daftar Anggaran**

- App bar + pemilih bulan (CMP-02).
- `card` total anggaran: nominal terpakai dari batas, `bar` progres, `badge` status.
- Daftar anggaran per kategori memakai pola `bud` (nama, `badge`, `bar`), diurutkan dari persentase terpakai tertinggi.
- `btn-secondary btn-block` "+ Atur anggaran".
- Kosong: CMP-06 dengan ajakan mengatur anggaran pertama.

**FEAT-03.2 Form Anggaran (tambah dan ubah)**

- Bottom sheet (CMP-04).
- `chip` pilihan target: Total bulanan | tiap kategori (satu terpilih).
- `field amount` Batas (Rp).
- `btn-primary` "Simpan", `btn-text` "Salin dari bulan lalu", `btn-text` "Hapus anggaran" (mode ubah).

**FEAT-03.3 Peringatan anggaran**

- Ambang mengikuti DS: aman < 80%, hampir habis 80–100%, terlewati > 100%.
- Tampil sebagai `badge` + `bar` di FEAT-03.1, `alert` bad di FEAT-01.1, dan `toast` saat menyimpan transaksi yang menembus ambang (aksi LIHAT ke FEAT-03.1).
- Tidak ada notifikasi push (di luar scope v1).

## FEAT-04 Grafik ringkasan

Tujuan: lihat ke mana uang pergi dalam satu layar.

**FEAT-04.1 Ringkasan Bulan**

- App bar + pemilih bulan (CMP-02).
- `card` 1, Masuk vs Keluar: dua batang (teal dan rose, CMP-10) dengan nilai, dan selisih di bawahnya.
- `card` 2, Pengeluaran per kategori: batang horizontal terurut dari terbesar, label nama, nilai, dan persen.
- `card` 3, Dibanding bulan lalu: pasangan batang (bulan ini rose, bulan lalu abu `n-500`) dan teks delta seperti "naik 12% dari bulan lalu".
- Tombol `btn-text` "Lihat sebagai daftar" untuk pengguna pembaca layar.
- Kosong: CMP-06 "Belum ada data untuk digambar".

**FEAT-04.2 Transaksi per Kategori**

- Ketuk batang kategori membuka FEAT-01.2 yang sudah terfilter kategori dan bulan tersebut.
- Tidak ada layar baru.

## Komponen DS yang sudah dipakai

`btn-primary`, `btn-secondary`, `btn-danger`, `btn-text`, `fab`, `field`, `field amount`, `field err`, `seg`, `chip`, `card`, `sum`, `tx`, `bud`, `bar`, `badge`, `alert`, `toast`, `nav`.

## Komponen baru untuk ditambahkan ke DS

- **CMP-01 App bar:** tinggi 56 dp, judul `title`, aksi kanan, tombol kembali opsional.
- **CMP-02 Pemilih bulan:** "‹ Desember 2026 ›", dua tombol panah 48 dp.
- **CMP-03 Pemilih tanggal:** gunakan pemilih tanggal bawaan Android.
- **CMP-04 Bottom sheet:** `surface`, sudut atas `r-lg`, pegangan, tutup dengan geser atau Batal.
- **CMP-05 Dialog konfirmasi:** judul, 1–2 kalimat, dua tombol; aksi merusak memakai `btn-danger`.
- **CMP-06 Empty state:** ikon, judul `title`, teks `body`, satu tombol aksi.
- **CMP-07 Header grup tanggal:** teks `caption` kapital, warna `text-2`.
- **CMP-08 Pemilih ikon:** grid ikon 48 dp, terpilih bergaya `chip on`.
- **CMP-09 Item kategori:** ikon bulat, nama, `badge` status, tinggi min 56 dp.
- **CMP-10 Batang grafik:** tinggi batang 12 dp, label dan nilai selalu tertulis, hanya warna teal, rose, dan abu.

## Urutan pengerjaan UI

1. FEAT-00 dan komponen CMP-01, CMP-06.
2. FEAT-01 (paling dulu karena jadi inti alur).
3. FEAT-02 lalu FEAT-03 (memakai CMP-04, CMP-05).
4. FEAT-04 terakhir (membutuhkan data dari fitur lain).
