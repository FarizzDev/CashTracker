import { useState, type CSSProperties, type ReactNode } from 'react'
import { Alert } from './Alert'
import { AmountField } from './AmountField'
import { Badge } from './Badge'
import { Button } from './Button'
import { Card } from './Card'
import { Chip } from './Chip'
import { DevNav } from './DevNav'
import { Fab } from './Fab'
import { Field } from './Field'
import { Segmented } from './Segmented'
import { ToastProvider } from './ToastProvider'
import { useToast } from './toast-context'

const page: CSSProperties = {
  minHeight: '100vh',
  padding: 'var(--s4)',
  paddingBottom: 'var(--s12)',
  background: 'var(--c-bg)',
  color: 'var(--c-text)',
}

const h2: CSSProperties = {
  margin: 'var(--s6) 0 var(--s2)',
  fontSize: 'var(--fs-title)',
  lineHeight: 'var(--lh-title)',
  fontWeight: 'var(--fw-title)',
}

const caption: CSSProperties = {
  margin: 'var(--s1) 0 0',
  color: 'var(--c-text-2)',
  fontSize: 'var(--fs-caption)',
  lineHeight: 'var(--lh-caption)',
}

const card: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 'var(--s3)',
  padding: 'var(--s3)',
  background: 'var(--c-surface)',
  border: '1px solid var(--c-divider)',
  borderRadius: 'var(--r-lg)',
}

const row: CSSProperties = {
  display: 'flex',
  flexWrap: 'wrap',
  gap: 'var(--s2)',
  alignItems: 'center',
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 style={h2}>{title}</h2>
      <div style={card}>{children}</div>
    </section>
  )
}

function ComponentsDemo() {
  const [amount, setAmount] = useState<number | null>(1250000)
  const [emptyAmount, setEmptyAmount] = useState<number | null>(null)
  const [name, setName] = useState('')
  const nameError = name.trim() === '' ? 'Nama wajib diisi' : undefined
  const [txType, setTxType] = useState<'out' | 'in'>('out')
  const [filter, setFilter] = useState<'all' | 'in' | 'out'>('all')
  const [reminder, setReminder] = useState(false)
  const [deleted, setDeleted] = useState(false)
  const { showToast } = useToast()

  return (
    <main style={page}>
      <DevNav />
      <h1
        style={{
          margin: 0,
          fontSize: 'var(--fs-title-lg)',
          lineHeight: 'var(--lh-title-lg)',
          fontWeight: 'var(--fw-title-lg)',
        }}
      >
        Komponen
      </h1>
      <p style={caption}>
        Tekan Tab untuk melihat fokus. Mode gelap mengikuti pengaturan sistem.
      </p>

      <Section title="Button">
        <div style={row}>
          <Button variant="primary">Primary</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="danger">Danger</Button>
          <Button variant="text">Text</Button>
        </div>
        <div style={caption}>Disabled</div>
        <div style={row}>
          <Button variant="primary" disabled>
            Primary
          </Button>
          <Button variant="secondary" disabled>
            Secondary
          </Button>
          <Button variant="danger" disabled>
            Danger
          </Button>
          <Button variant="text" disabled>
            Text
          </Button>
        </div>
        <div style={caption}>Block</div>
        <Button block>Simpan</Button>
        <Button variant="secondary" block>
          + Tambah kategori
        </Button>
        <Button variant="danger" block>
          Hapus
        </Button>
        <Button block disabled>
          Simpan
        </Button>
      </Section>

      <Section title="Fab">
        <div style={row}>
          <Fab fixed={false} label="Tambah transaksi" />
        </div>
        <p style={caption}>
          56 × 56 dp. Di layar asli dipasang fixed di kanan bawah (prop fixed,
          default aktif).
        </p>
      </Section>

      <Section title="Field">
        <Field label="Catatan (opsional)" placeholder="Mis. makan siang" />
        <Field
          label="Nama kategori"
          hint="Unik untuk tiap tipe."
          placeholder="Mis. Langganan"
        />
        <Field
          label="Nama (dengan validasi)"
          value={name}
          onChange={(e) => setName(e.target.value)}
          error={nameError}
          hint="Ketik untuk menghilangkan error."
        />
        <Field
          label="Kategori"
          error="Pilih kategori dulu."
          defaultValue="Makan"
        />
        <Field label="Disabled" disabled defaultValue="Tidak bisa diubah" />
      </Section>

      <Section title="AmountField">
        <AmountField
          label="Nominal (Rp)"
          value={amount}
          onValueChange={setAmount}
          hint="Ketik angka; titik ribuan otomatis."
        />
        <p style={caption}>
          Nilai keluar:{' '}
          <strong data-testid="amount-value">
            {amount === null ? 'null' : amount}
          </strong>{' '}
          ({amount === null ? 'null' : 'integer rupiah'})
        </p>
        <AmountField
          label="Nominal kosong"
          value={emptyAmount}
          onValueChange={setEmptyAmount}
          error={
            emptyAmount === null || emptyAmount <= 0
              ? 'Nominal harus lebih dari 0.'
              : undefined
          }
        />
        <AmountField
          label="Nominal (disabled)"
          value={35000}
          onValueChange={() => {}}
          disabled
        />
      </Section>

      <Section title="Segmented">
        <Segmented<'out' | 'in'>
          label="Tipe transaksi"
          value={txType}
          onChange={setTxType}
          options={[
            { value: 'out', label: 'Pengeluaran' },
            { value: 'in', label: 'Pemasukan' },
          ]}
        />
        <p style={caption}>
          Terpilih: <strong data-testid="seg-value">{txType}</strong>. Panah
          kiri/kanan memindahkan pilihan.
        </p>
      </Section>

      <Section title="Chip">
        <div style={row}>
          {(
            [
              ['all', 'Semua'],
              ['in', 'Masuk'],
              ['out', 'Keluar'],
            ] as const
          ).map(([value, label]) => (
            <Chip
              key={value}
              on={filter === value}
              onClick={() => setFilter(value)}
            >
              {label}
            </Chip>
          ))}
        </div>
        <div style={caption}>On / off (toggle)</div>
        <div style={row}>
          <Chip on={reminder} onClick={() => setReminder((v) => !v)}>
            Tampilkan arsip
          </Chip>
          <Chip on={false}>Off</Chip>
          <Chip on>On</Chip>
        </div>
        <div style={caption}>Chip aksi (bukan toggle)</div>
        <div style={row}>
          <Chip>+ Baru</Chip>
        </div>
      </Section>

      <Section title="Card">
        <Card>
          <strong>Saldo Desember</strong>
          <div
            className="tabular-nums"
            style={{
              fontSize: 'var(--fs-display)',
              lineHeight: 'var(--lh-display)',
              fontWeight: 'var(--fw-display)',
            }}
          >
            Rp 3.250.000
          </div>
        </Card>
        <Card as="section" aria-label="Contoh kartu kedua">
          Kartu sebagai grup daftar.
        </Card>
      </Section>

      <Section title="Badge">
        <div style={row}>
          <Badge status="ok">Aman</Badge>
          <Badge status="warn">Hampir habis · 92%</Badge>
          <Badge status="over">Terlewati</Badge>
        </div>
      </Section>

      <Section title="Alert">
        <Alert variant="info">
          Data hanya tersimpan di HP ini. Cadangkan sebelum ganti perangkat.
        </Alert>
        <Alert variant="bad">Anggaran Hiburan sudah terlewati.</Alert>
      </Section>

      <Section title="Toast">
        <div style={row}>
          <Button
            variant="secondary"
            onClick={() => showToast({ message: 'Transaksi disimpan' })}
          >
            Toast biasa
          </Button>
          <Button
            variant="secondary"
            onClick={() => {
              setDeleted(false)
              showToast({
                message: 'Transaksi dihapus',
                actionLabel: 'BATALKAN',
                onAction: () => setDeleted(true),
                duration: 6000,
              })
            }}
          >
            Toast dengan aksi
          </Button>
        </div>
        <p style={caption}>
          Satu toast aktif; toast baru menggantikan yang lama.
          {deleted && ' Aksi BATALKAN dipanggil.'}
        </p>
      </Section>

      <Fab label="Tambah transaksi (fixed)" />
    </main>
  )
}

export default function ComponentsPage() {
  return (
    <ToastProvider>
      <ComponentsDemo />
    </ToastProvider>
  )
}
