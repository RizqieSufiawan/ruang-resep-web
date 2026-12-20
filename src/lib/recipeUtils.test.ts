import { describe, expect, it } from 'vitest'
import {
  draftToFormInput,
  filterRecipes,
  formatDuration,
  thumbnailUrl,
  validateRecipeForm,
  type Recipe,
  type RecipeFormInput,
} from './recipeUtils'

// ---------- Data bantu ----------

function makeForm(overrides: Partial<RecipeFormInput> = {}): RecipeFormInput {
  return {
    name: 'Nasi Goreng',
    category: 'Makanan',
    author: 'Rizqie',
    image: '',
    description: 'Nasi goreng rumahan.',
    duration: '25',
    servings: '2',
    difficulty: 'Mudah',
    ingredients: '2 piring nasi\n2 butir telur',
    steps: 'Tumis bawang.\nMasukkan nasi.',
    ...overrides,
  }
}

function makeRecipe(id: number, name: string, category: string, ingredients: string[]): Recipe {
  return {
    id,
    name,
    category,
    author: 'Tester',
    image: null,
    rating: 0,
    views: 0,
    description: '-',
    duration: 30,
    servings: 2,
    difficulty: 'Mudah',
    ingredients,
    steps: ['-'],
    createdAt: '2026-12-20T00:00:00.000Z',
  }
}

const recipes: Recipe[] = [
  makeRecipe(1, 'Nasi Goreng', 'Makanan', ['nasi', 'telur', 'kecap']),
  makeRecipe(2, 'Es Teh Manis', 'Minuman', ['teh', 'gula', 'es batu']),
  makeRecipe(3, 'Telur Dadar', 'Makanan', ['telur', 'daun bawang']),
]

// ---------- validateRecipeForm ----------

describe('validateRecipeForm', () => {
  it('mengembalikan objek kosong untuk form yang lengkap dan valid (happy path)', () => {
    // Arrange
    const form = makeForm({ image: 'https://contoh.com/nasi.jpg' })

    // Act
    const errors = validateRecipeForm(form)

    // Assert
    expect(errors).toEqual({})
  })

  it('menolak nama yang kurang dari 3 karakter setelah spasi dibuang', () => {
    // Arrange
    const form = makeForm({ name: '  ab  ' })

    // Act
    const errors = validateRecipeForm(form)

    // Assert
    expect(errors.name).toBe('Nama resep minimal 3 karakter.')
    expect(Object.keys(errors)).toEqual(['name'])
  })

  it('menolak durasi dan porsi yang bukan bilangan bulat atau di luar batas', () => {
    // Arrange
    const form = makeForm({ duration: '0', servings: '2.5' })

    // Act
    const errors = validateRecipeForm(form)

    // Assert
    expect(errors.duration).toBeDefined()
    expect(errors.servings).toBeDefined()
  })

  it('menolak bahan/langkah yang hanya berisi baris kosong dan URL gambar tanpa http', () => {
    // Arrange
    const form = makeForm({ ingredients: '\n   \n', steps: '', image: 'gambar.jpg' })

    // Act
    const errors = validateRecipeForm(form)

    // Assert
    expect(errors.ingredients).toBe('Isi minimal satu bahan.')
    expect(errors.steps).toBe('Isi minimal satu langkah.')
    expect(errors.image).toBe('URL gambar harus diawali http:// atau https://.')
  })

  it('tidak mengubah objek input', () => {
    // Arrange
    const form = makeForm({ name: '  Soto  ' })
    const copy = { ...form }

    // Act
    validateRecipeForm(form)

    // Assert
    expect(form).toEqual(copy)
  })
})

// ---------- filterRecipes ----------

describe('filterRecipes', () => {
  it('mencari berdasarkan nama tanpa peka huruf besar/kecil (happy path)', () => {
    // Arrange
    const filter = { search: 'NASI', category: 'Semua' }

    // Act
    const result = filterRecipes(recipes, filter)

    // Assert
    expect(result.map((r) => r.id)).toEqual([1])
  })

  it('juga mencocokkan bahan dan bisa digabung dengan filter kategori', () => {
    // Arrange
    const filter = { search: ' telur ', category: 'makanan' }

    // Act
    const result = filterRecipes(recipes, filter)

    // Assert
    expect(result.map((r) => r.id)).toEqual([1, 3])
  })

  it('mengembalikan array kosong kalau tidak ada yang cocok', () => {
    // Arrange
    const filter = { search: 'rendang', category: '' }

    // Act
    const result = filterRecipes(recipes, filter)

    // Assert
    expect(result).toEqual([])
  })

  it('kata kunci kosong + semua kategori mengembalikan array baru berisi semua resep', () => {
    // Arrange
    const filter = { search: '   ', category: '' }

    // Act
    const result = filterRecipes(recipes, filter)

    // Assert
    expect(result).toEqual(recipes)
    expect(result).not.toBe(recipes)
  })
})

// ---------- formatDuration ----------

describe('formatDuration', () => {
  it('menampilkan menit saja untuk durasi di bawah 60 (happy path)', () => {
    // Arrange
    const minutes = 45

    // Act
    const text = formatDuration(minutes)

    // Assert
    expect(text).toBe('45 menit')
  })

  it('menampilkan jam dan menit, atau jam saja untuk kelipatan 60', () => {
    // Arrange
    const campuran = 90
    const pas = 120

    // Act
    const hasilCampuran = formatDuration(campuran)
    const hasilPas = formatDuration(pas)

    // Assert
    expect(hasilCampuran).toBe('1 jam 30 menit')
    expect(hasilPas).toBe('2 jam')
  })

  it('membulatkan angka desimal ke menit terdekat', () => {
    // Arrange
    const minutes = 59.6

    // Act
    const text = formatDuration(minutes)

    // Assert
    expect(text).toBe('1 jam')
  })

  it.each([0, -10, Number.NaN, Number.POSITIVE_INFINITY])(
    'mengembalikan "-" untuk input tidak valid (%s)',
    (invalid) => {
      // Arrange (input dari parameter)

      // Act
      const text = formatDuration(invalid)

      // Assert
      expect(text).toBe('-')
    },
  )
})

// ---------- thumbnailUrl ----------

describe('thumbnailUrl', () => {
  const meal = 'https://www.themealdb.com/images/media/meals/abc123.jpg'

  it('menambahkan akhiran ukuran untuk gambar TheMealDB (happy path)', () => {
    // Arrange
    const size = 'medium' as const

    // Act
    const result = thumbnailUrl(meal, size)

    // Assert
    expect(result).toBe(`${meal}/medium`)
  })

  it('mengganti akhiran ukuran yang sudah ada, tidak menumpuknya', () => {
    // Arrange
    const alreadySmall = `${meal}/small`

    // Act
    const result = thumbnailUrl(alreadySmall, 'large')

    // Assert
    expect(result).toBe(`${meal}/large`)
  })

  it('mengembalikan URL dari situs lain apa adanya', () => {
    // Arrange
    const other = 'https://contoh.com/nasi-goreng.jpg'

    // Act
    const result = thumbnailUrl(other, 'small')

    // Assert
    expect(result).toBe(other)
  })

  it.each([null, undefined, '', '   '])('mengembalikan null untuk input kosong (%s)', (empty) => {
    // Arrange (input dari parameter)

    // Act
    const result = thumbnailUrl(empty, 'medium')

    // Assert
    expect(result).toBeNull()
  })
})

// ---------- draftToFormInput ----------

describe('draftToFormInput', () => {
  const draft = {
    name: 'Soto Ayam',
    category: 'Makanan',
    description: 'Soto kuning.',
    duration: 60,
    servings: 4,
    difficulty: 'Sedang',
    ingredients: ['ayam', 'kunyit'],
    steps: ['Rebus ayam.', 'Masukkan bumbu.'],
    warnings: [],
  }

  it('mengisi form dari draf AI (happy path)', () => {
    // Arrange
    const current = makeForm({ name: '', author: 'Rizqie' })

    // Act
    const form = draftToFormInput(draft, current)

    // Assert
    expect(form.name).toBe('Soto Ayam')
    expect(form.duration).toBe('60')
    expect(form.ingredients).toBe('ayam\nkunyit')
    expect(form.steps).toBe('Rebus ayam.\nMasukkan bumbu.')
  })

  it('mempertahankan penulis dan gambar yang sudah diisi pengguna', () => {
    // Arrange
    const current = makeForm({ author: 'Rizqie', image: 'https://contoh.com/a.jpg' })

    // Act
    const form = draftToFormInput(draft, current)

    // Assert
    expect(form.author).toBe('Rizqie')
    expect(form.image).toBe('https://contoh.com/a.jpg')
  })

  it('mengubah angka null menjadi string kosong supaya form tidak lolos validasi', () => {
    // Arrange
    const kosong = { ...draft, duration: null, servings: null }

    // Act
    const form = draftToFormInput(kosong, makeForm())

    // Assert
    expect(form.duration).toBe('')
    expect(form.servings).toBe('')
    expect(validateRecipeForm(form).duration).toBeDefined()
  })
})
