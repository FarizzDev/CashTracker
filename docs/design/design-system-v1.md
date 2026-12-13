# Cash Tracker – Design System v1

Dua warna utama (Teal dan Rose) + netral. Mode terang dan gelap (ganti lewat tombol di bawah). Mobile first (acuan lebar 360 dp). Semua pasangan teks/latar di bawah sudah dihitung dan lolos WCAG 2.1 AA.

## 1. Prinsip

Teal = pemasukan, aksi utama, kondisi aman. Rose = pengeluaran, bahaya, anggaran terlewati. Makna tidak pernah hanya dari warna: selalu ada tanda +/−, label teks, atau pola.

## 2. Token warna: mode terang

Warna utama

`teal-700` #0F766E · primary putih di atasnya 5.47:1

`teal-800` #115E59 · pressed putih 7.58:1

`teal-50` #F0FDFA · tint teal-800 di atasnya 7.27:1

`rose-700` #BE123C · expense/danger putih 6.29:1

`rose-800` #9F1239 · pressed putih 8.02:1

`rose-50` #FFF1F2 · tint rose-800 di atasnya 7.30:1

Netral (slate)

`n-900` #0F172A · teks utama di putih 17.85:1

`n-600` #475569 · teks sekunder di putih 7.58:1

`n-500` #64748B · border input di putih 4.76:1 (UI ≥ 3:1)

`n-200` #E2E8F0 · divider, track dekoratif saja

`n-50` #F8FAFC · latar layar

`n-0` #FFFFFF · permukaan kartu

Pasangan teks yang diizinkan

| Teks | Latar | Rasio |
| --- | --- | --- |
| n-900 | n-50 / n-0 | 17.1 / 17.9 |
| n-600 | n-50 / n-0 | 7.2 / 7.6 |
| teal-700 (jumlah masuk, link) | n-0 / n-50 / teal-50 | 5.5 / 5.2 / 5.3 |
| rose-700 (jumlah keluar, error) | n-0 / n-50 | 6.3 / 6.0 |
| putih | teal-700 / rose-700 | 5.5 / 6.3 |

Dilarang: teks teal-700 atau rose-700 di atas n-200 (4.4 untuk teal, gagal untuk teks kecil), dan warna abu lebih terang dari n-500 untuk teks atau border input.

## 2b. Token warna: mode gelap

Hue sama, tetapi dipakai lebih terang agar kontras di latar gelap. Karena tombol kini berlatar terang, teks di atasnya gelap (token `on-primary`, `on-expense`). Latar bukan hitam murni supaya nyaman di mata.

`bg` #0B1220 · latar layar

`surface` #162033 · kartu

`divider / track` #2A3750

`text` #F1F5F9 di bg 17.1:1 · surface 14.9:1

`text-2` #A8B3C4 di bg 8.8:1 · surface 7.7:1

`border-ui` #8A98AE di surface 5.6:1

`primary (teal-400)` #2DD4BF di surface 8.8:1

`primary-press` #5EEAD4

`primary-tint` #0D3B38 teks #99F6E4 di atasnya 9.8:1

`expense (rose-400)` #FB7185 di surface 6.1:1

`expense-press` #FDA4AF

`expense-tint` #3B1220 teks #FECDD3 di atasnya 11.5:1

| Teks | Latar | Rasio |
| --- | --- | --- |
| primary #2DD4BF (jumlah masuk, link) | bg / surface / tint | 10.1 / 8.8 / 6.6 |
| expense #FB7185 (jumlah keluar, error) | bg / surface / tint | 7.0 / 6.1 / 6.0 |
| on-primary #042F2E | primary #2DD4BF | 7.8 |
| on-expense #2A0A12 | expense #FB7185 | 6.8 |
| text-2 #A8B3C4 | track #2A3750 | 5.6 |

## 3. Tipografi

Font sistem Android (Roboto) agar offline dan ringan. Satuan sp. Angka uang pakai `tabular-nums`. Teks terkecil 12 sp.

| Token | Ukuran / baris | Berat | Pakai untuk |
| --- | --- | --- | --- |
| `display` | 32 / 40 | 700 | Saldo, input nominal |
| `title-lg` | 24 / 32 | 700 | Judul layar |
| `title` | 20 / 28 | 600 | Judul bagian, kartu |
| `body-lg` | 16 / 24 | 400 / 500 | Isi, nama transaksi, tombol (600) |
| `body` | 14 / 20 | 400 / 500 | Label field, info sekunder |
| `caption` | 12 / 16 | 400 / 600 | Tanggal, hint, badge, label nav |

## 4. Spacing, radius, ukuran

| Token | Nilai | Token | Nilai |
| --- | --- | --- | --- |
| `s1` | 4 | `r-sm` | 8 (badge, segmen) |
| `s2` | 8 | `r-md` | 12 (tombol, input) |
| `s3` | 12 | `r-lg` | 16 (kartu, FAB) |
| `s4` | 16 (margin layar) | `r-full` | 999 (chip, progres) |
| `s5 / s6` | 20 / 24 | Target sentuh | min 48 × 48 dp |
| `s8 / s12` | 32 / 48 | Fokus | outline 3 px n-900 |

## 5. Komponen

### Tombol

FAB 56 dp, satu per layar (Beranda)

### Form transaksi

Nominal (Rp)

Catatan Contoh pesan error: pilih kategori dulu.

### Beranda: ringkasan dan transaksi

Saldo Desember

Rp 3.250.000

↑ Masuk 5.000.000 ↓ Keluar 1.750.000

🍜

**Makan siang** Makan · 12 Des

− Rp 35.000

💼

**Gaji** Gaji · 1 Des

\+ Rp 5.000.000

### Progres anggaran (3 status)

Makan Aman · sisa Rp 600.000

Transport Hampir habis · 92%

Hiburan Terlewati Rp 50.000

Ambang: aman \< 80%, hampir habis 80–100% (rose + pola garis), terlewati > 100% (rose solid + label).

### Alert, toast, navigasi

ℹ️ Data hanya tersimpan di HP ini. Cadangkan sebelum ganti perangkat.

⚠️ Anggaran Hiburan sudah terlewati.

Transaksi dihapus **BATALKAN**

## 6. Grafik

Pakai hanya dua seri: masuk = teal-700, keluar = rose-700. Pengeluaran per kategori: urutkan dari terbesar, satu warna (rose-700) dengan label nilai dan nama di setiap batang; hindari legenda warna-warni. Bulan lalu = versi garis/pola dari warna yang sama atau n-500. Sertakan angka di label, bukan hanya warna.

## 7. Token siap salin

```
:root{
  --teal-50:#F0FDFA; --teal-700:#0F766E; --teal-800:#115E59;
  --rose-50:#FFF1F2; --rose-700:#BE123C; --rose-800:#9F1239;
  --n-900:#0F172A; --n-600:#475569; --n-500:#64748B;
  --n-200:#E2E8F0; --n-50:#F8FAFC; --n-0:#FFFFFF;
  --c-primary:var(--teal-700); --c-expense:var(--rose-700); --c-income:var(--teal-700);
  --c-bg:var(--n-50); --c-surface:var(--n-0); --c-text:var(--n-900); --c-text-2:var(--n-600);
  --s1:4px;--s2:8px;--s3:12px;--s4:16px;--s5:20px;--s6:24px;--s8:32px;--s12:48px;
  --r-sm:8px;--r-md:12px;--r-lg:16px;--r-full:999px;
  --c-on-primary:#fff; --c-on-expense:#fff; --c-on-ptint:var(--teal-800); --c-on-etint:var(--rose-800);
  --c-track:var(--n-200); --c-focus:var(--n-900);
}
/* mode gelap: pasang di @media (prefers-color-scheme:dark) atau [data-theme="dark"] */
:root[data-theme="dark"]{
  --c-primary:#2DD4BF; --c-primary-press:#5EEAD4; --c-primary-tint:#0D3B38;
  --c-expense:#FB7185; --c-expense-press:#FDA4AF; --c-expense-tint:#3B1220; --c-income:#2DD4BF;
  --c-bg:#0B1220; --c-surface:#162033; --c-divider:#2A3750;
  --c-text:#F1F5F9; --c-text-2:#A8B3C4; --c-border-ui:#8A98AE;
  --c-on-primary:#042F2E; --c-on-expense:#2A0A12; --c-on-ptint:#99F6E4; --c-on-etint:#FECDD3;
  --c-track:#2A3750; --c-focus:#F1F5F9; color-scheme:dark;
}
```

## 8. Aturan aksesibilitas

Target sentuh ≥ 48 dp. Border input ≥ 3:1 (n-500). Fokus terlihat selalu. Status anggaran dan jenis transaksi selalu disertai teks atau tanda (+/−), bukan warna saja. Dukung font besar sistem: layout tidak boleh memotong teks (pakai min-height, bukan height). Setiap ikon yang berdiri sendiri wajib punya label aksesibilitas. Komponen hanya boleh memakai token semantik (`--c-*`), tidak pernah hex atau skala warna mentah, sehingga mode terang dan gelap berganti otomatis mengikuti pengaturan sistem.