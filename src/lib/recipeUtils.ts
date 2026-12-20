// Fungsi-fungsi murni Ruang Resep: tidak menyentuh DOM, tidak memanggil API,
// dan hasilnya hanya bergantung pada argumen. Karena itu mudah diuji.

export interface Recipe {
  id: number
  name: string
  category: string
  author: string
  image?: string | null
  rating: number
  views: number
  description: string
  duration: number
  servings: number
  difficulty: string
  ingredients: string[]
  steps: string[]
  createdAt: string
}

// Isi form selalu string (dari <input>), jadi angka dan daftar masih berupa teks.
export interface RecipeFormInput {
  name: string
  category: string
  author: string
  image: string
  description: string
  duration: string
  servings: string
  difficulty: string
  ingredients: string
  steps: string
}

export type RecipeFormErrors = Partial<Record<keyof RecipeFormInput, string>>

export const DIFFICULTIES = ['Mudah', 'Sedang', 'Sulit'] as const

// Memecah teks textarea menjadi daftar, satu baris = satu item. Baris kosong dibuang.
export function splitLines(text: string): string[] {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
}

function isWholeNumberInRange(value: string, min: number, max: number): boolean {
  const trimmed = value.trim()
  if (!/^\d+$/.test(trimmed)) return false
  const num = Number(trimmed)
  return num >= min && num <= max
}

/**
 * Kontrak validateRecipeForm
 * - Mengembalikan objek kosong {} kalau semua isian valid.
 * - Mengembalikan pesan error per field yang salah; field yang valid tidak muncul.
 * - Nama minimal 3 karakter (spasi di awal/akhir tidak dihitung).
 * - Kategori, penulis, dan deskripsi wajib diisi.
 * - Durasi bilangan bulat 1–1440 menit, porsi bilangan bulat 1–50.
 * - Tingkat kesulitan harus Mudah, Sedang, atau Sulit.
 * - Bahan dan langkah minimal 1 baris yang tidak kosong.
 * - Gambar boleh kosong; kalau diisi harus diawali http:// atau https://.
 * - Tidak boleh mengubah objek input.
 */
export function validateRecipeForm(input: RecipeFormInput): RecipeFormErrors {
  const errors: RecipeFormErrors = {}

  if (input.name.trim().length < 3) {
    errors.name = 'Nama resep minimal 3 karakter.'
  }
  if (input.category.trim() === '') {
    errors.category = 'Kategori wajib diisi.'
  }
  if (input.author.trim() === '') {
    errors.author = 'Nama penulis wajib diisi.'
  }
  if (input.description.trim() === '') {
    errors.description = 'Deskripsi wajib diisi.'
  }
  if (!isWholeNumberInRange(input.duration, 1, 1440)) {
    errors.duration = 'Durasi harus bilangan bulat 1–1440 menit.'
  }
  if (!isWholeNumberInRange(input.servings, 1, 50)) {
    errors.servings = 'Porsi harus bilangan bulat 1–50.'
  }
  if (!(DIFFICULTIES as readonly string[]).includes(input.difficulty)) {
    errors.difficulty = 'Pilih tingkat kesulitan: Mudah, Sedang, atau Sulit.'
  }
  if (splitLines(input.ingredients).length === 0) {
    errors.ingredients = 'Isi minimal satu bahan.'
  }
  if (splitLines(input.steps).length === 0) {
    errors.steps = 'Isi minimal satu langkah.'
  }
  const image = input.image.trim()
  if (image !== '' && !/^https?:\/\//i.test(image)) {
    errors.image = 'URL gambar harus diawali http:// atau https://.'
  }

  return errors
}

export interface RecipeFilter {
  search: string
  category: string // '' atau 'Semua' berarti semua kategori
}

/**
 * Kontrak filterRecipes
 * - Mengembalikan array baru; array asli tidak diubah.
 * - Pencarian tidak peka huruf besar/kecil dan spasi di awal/akhir diabaikan.
 * - Resep cocok kalau kata kunci ada di nama ATAU di salah satu bahannya.
 * - Kategori '' atau 'Semua' berarti tidak difilter per kategori;
 *   selain itu kategori harus sama persis (tidak peka huruf besar/kecil).
 * - Kata kunci kosong + kategori semua = semua resep dengan urutan yang sama.
 * - Tidak ada yang cocok = array kosong, bukan error.
 */
export function filterRecipes(recipes: Recipe[], filter: RecipeFilter): Recipe[] {
  const keyword = filter.search.trim().toLowerCase()
  const category = filter.category.trim().toLowerCase()
  const allCategories = category === '' || category === 'semua'

  return recipes.filter((recipe) => {
    if (!allCategories && recipe.category.toLowerCase() !== category) {
      return false
    }
    if (keyword === '') return true
    return (
      recipe.name.toLowerCase().includes(keyword) ||
      recipe.ingredients.some((item) => item.toLowerCase().includes(keyword))
    )
  })
}

/**
 * Kontrak formatDuration
 * - Mengubah menit menjadi teks yang mudah dibaca.
 * - < 60 menit: "45 menit". Kelipatan 60: "2 jam". Lainnya: "1 jam 30 menit".
 * - Angka desimal dibulatkan ke menit terdekat.
 * - Input tidak valid (0, negatif, NaN, Infinity) menghasilkan "-", tidak melempar error.
 */
export function formatDuration(minutes: number): string {
  if (!Number.isFinite(minutes)) return '-'
  const total = Math.round(minutes)
  if (total <= 0) return '-'

  const hours = Math.floor(total / 60)
  const rest = total % 60

  if (hours === 0) return `${rest} menit`
  if (rest === 0) return `${hours} jam`
  return `${hours} jam ${rest} menit`
}

export type ThumbnailSize = 'small' | 'medium' | 'large'

/**
 * Kontrak thumbnailUrl
 * - Untuk gambar dari themealdb.com / thecocktaildb.com (berakhiran .jpg/.jpeg/.png),
 *   menambahkan akhiran ukuran: ".../foto.jpg" -> ".../foto.jpg/medium".
 * - Gambar dari situs lain dikembalikan apa adanya (tidak semua situs punya versi kecil).
 * - URL yang sudah berakhiran /small, /medium, atau /large diganti ukurannya, tidak ditumpuk.
 * - Input kosong atau null menghasilkan null.
 */
export function thumbnailUrl(
  url: string | null | undefined,
  size: ThumbnailSize,
): string | null {
  if (!url || url.trim() === '') return null
  const clean = url.trim().replace(/\/(small|medium|large)$/i, '')
  const supported = /^https?:\/\/(www\.)?the(meal|cocktail)db\.com\/.+\.(jpe?g|png)$/i
  if (!supported.test(clean)) return url.trim()
  return `${clean}/${size}`
}

// Mengubah isi form (string) menjadi body untuk POST /recipes.
// Dipanggil hanya setelah validateRecipeForm mengembalikan {}.
export function toCreatePayload(input: RecipeFormInput) {
  const image = input.image.trim()
  return {
    name: input.name.trim(),
    category: input.category.trim(),
    author: input.author.trim(),
    ...(image !== '' && { image }),
    description: input.description.trim(),
    duration: Number(input.duration.trim()),
    servings: Number(input.servings.trim()),
    difficulty: input.difficulty,
    ingredients: splitLines(input.ingredients),
    steps: splitLines(input.steps),
  }
}

// Bentuk draf yang dikembalikan POST /ai/parse-recipe (sudah dinormalisasi backend).
export interface RecipeDraft {
  name: string
  category: string
  description: string
  duration: number | null
  servings: number | null
  difficulty: string
  ingredients: string[]
  steps: string[]
  warnings: string[]
}

/**
 * Kontrak draftToFormInput
 * - Mengubah draf AI menjadi isi form (semua string), tanpa menyimpan apa pun.
 * - Bahan dan langkah digabung satu per baris.
 * - Angka null menjadi string kosong supaya pengguna mengisinya sendiri.
 * - Penulis dan URL gambar tidak diisi AI: nilai yang sudah ada di form dipertahankan.
 */
export function draftToFormInput(draft: RecipeDraft, current: RecipeFormInput): RecipeFormInput {
  return {
    ...current,
    name: draft.name,
    category: draft.category,
    description: draft.description,
    duration: draft.duration === null ? '' : String(draft.duration),
    servings: draft.servings === null ? '' : String(draft.servings),
    difficulty: draft.difficulty,
    ingredients: draft.ingredients.join('\n'),
    steps: draft.steps.join('\n'),
  }
}
