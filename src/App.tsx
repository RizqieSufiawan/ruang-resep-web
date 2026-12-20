import { useEffect, useMemo, useState } from 'react'
import { getRecipes } from './api'
import RecipeCard from './components/RecipeCard'
import RecipeForm from './components/RecipeForm'
import { useDebounce } from './hooks/useDebounce'
import { filterRecipes, type Recipe } from './lib/recipeUtils'

const CATEGORIES = ['Semua', 'Makanan', 'Minuman', 'Kue']
const PAGE_SIZE = 12 // jumlah kartu per "halaman" (Muat lagi)
const PRIORITY_COUNT = 3 // kartu baris pertama yang tidak di-lazy-load

export default function App() {
  const [recipes, setRecipes] = useState<Recipe[]>([])
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading')
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('Semua')
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)
  const [showForm, setShowForm] = useState(false)

  useEffect(() => {
    getRecipes()
      .then((data) => {
        setRecipes(data)
        setStatus('success')
      })
      .catch(() => setStatus('error'))
  }, [])

  // Optimisasi 1: debounce, filter baru jalan 300 ms setelah pengguna berhenti mengetik.
  const debouncedSearch = useDebounce(search, 300)

  // useMemo: filter hanya dihitung ulang kalau data atau kriteria filternya berubah.
  const filtered = useMemo(
    () => filterRecipes(recipes, { search: debouncedSearch, category }),
    [recipes, debouncedSearch, category],
  )

  // Optimisasi 2: pagination "Muat lagi", hanya PAGE_SIZE kartu pertama yang dirender.
  const shown = filtered.slice(0, visibleCount)

  function handleSearch(value: string) {
    setSearch(value)
    setVisibleCount(PAGE_SIZE)
  }

  function handleCategory(value: string) {
    setCategory(value)
    setVisibleCount(PAGE_SIZE)
  }

  return (
    <>
      <header className="header">
        <div className="container header-inner">
          <h1>Ruang Resep</h1>
          <button className="btn-outline" onClick={() => setShowForm(!showForm)}>
            {showForm ? 'Tutup form' : '+ Tambah resep'}
          </button>
        </div>
      </header>

      <main className="container">
        {showForm && (
          <section className="panel">
            <h2>Tambah resep</h2>
            <RecipeForm onCreated={(r) => setRecipes((prev) => [r, ...prev])} />
          </section>
        )}

        <section className="toolbar">
          <input
            type="search"
            placeholder="Cari nama resep atau bahan…"
            aria-label="Cari resep"
            value={search}
            onChange={(e) => handleSearch(e.target.value)}
          />
          <select
            aria-label="Filter kategori"
            value={category}
            onChange={(e) => handleCategory(e.target.value)}
          >
            {CATEGORIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </section>

        {status === 'loading' && <p className="info">Memuat resep…</p>}
        {status === 'error' && (
          <p className="info error">Gagal memuat resep. Pastikan backend berjalan.</p>
        )}
        {status === 'success' && (
          <>
            <p className="info">
              Menampilkan {shown.length} dari {filtered.length} resep
            </p>
            <div className="grid">
              {shown.map((recipe, index) => (
                <RecipeCard
                  key={recipe.id}
                  recipe={recipe}
                  priority={index < PRIORITY_COUNT}
                />
              ))}
            </div>
            {shown.length < filtered.length && (
              <div className="load-more">
                <button onClick={() => setVisibleCount((n) => n + PAGE_SIZE)}>
                  Muat lagi
                </button>
              </div>
            )}
          </>
        )}
      </main>

      <footer className="footer">Ruang Resep · Muhammad Rizqie Sufiawan · 103022400069</footer>
    </>
  )
}
