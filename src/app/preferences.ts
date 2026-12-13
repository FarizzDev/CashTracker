import { Preferences } from '@capacitor/preferences'

/**
 * Baca satu nilai dari Preferences. Di Android memakai DataStore native;
 * di browser plugin web Capacitor otomatis jatuh ke localStorage. Bila
 * penyimpanan tidak tersedia (mis. mode privat ketat), hasilnya null.
 */
export async function getPreference(key: string): Promise<string | null> {
  try {
    const { value } = await Preferences.get({ key })
    return value
  } catch {
    return null
  }
}

/** Simpan satu nilai; gagal menyimpan tidak boleh memblokir pemakaian app. */
export async function setPreference(key: string, value: string): Promise<void> {
  try {
    await Preferences.set({ key, value })
  } catch {
    // Diabaikan: preferensi hanya optimisasi, bukan sumber data.
  }
}

/** Hapus satu nilai (dipakai pengaturan data lokal). */
export async function removePreference(key: string): Promise<void> {
  try {
    await Preferences.remove({ key })
  } catch {
    // Diabaikan.
  }
}
