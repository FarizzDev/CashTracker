/** Batas digit nominal (rupiah) agar selalu aman sebagai integer JS. */
export const MAX_RUPIAH_DIGITS = 12

/** 1234567 → "1.234.567". Hanya untuk integer tak negatif. */
export function formatThousands(amount: number): string {
  if (!Number.isSafeInteger(amount) || amount < 0) return ''
  return String(amount).replace(/\B(?=(\d{3})+(?!\d))/g, '.')
}

/**
 * Teks bebas → integer rupiah. Hanya digit yang dipakai, nol di depan dibuang,
 * dan digit di atas MAX_RUPIAH_DIGITS diabaikan. Tanpa digit → null.
 */
export function parseRupiah(input: string): number | null {
  const digits = input.replace(/\D/g, '').slice(0, MAX_RUPIAH_DIGITS)
  if (digits === '') return null
  return Number(digits)
}
