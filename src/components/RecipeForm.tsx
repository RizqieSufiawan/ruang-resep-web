import { useState, type ChangeEvent, type FormEvent } from 'react'
import { createRecipe } from '../api'
import AiAssist from './AiAssist'
import {
  DIFFICULTIES,
  draftToFormInput,
  toCreatePayload,
  validateRecipeForm,
  type Recipe,
  type RecipeDraft,
  type RecipeFormErrors,
  type RecipeFormInput,
} from '../lib/recipeUtils'

const EMPTY_FORM: RecipeFormInput = {
  name: '',
  category: 'Makanan',
  author: '',
  image: '',
  description: '',
  duration: '',
  servings: '',
  difficulty: 'Mudah',
  ingredients: '',
  steps: '',
}

interface Props {
  onCreated: (recipe: Recipe) => void
}

export default function RecipeForm({ onCreated }: Props) {
  const [form, setForm] = useState<RecipeFormInput>(EMPTY_FORM)
  const [errors, setErrors] = useState<RecipeFormErrors>({})
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  // Peringatan dari draf AI; null berarti form tidak sedang berisi draf AI.
  const [aiWarnings, setAiWarnings] = useState<string[] | null>(null)

  function applyDraft(draft: RecipeDraft) {
    // Human-in-the-loop: hasil AI hanya mengisi form, tidak disimpan ke database.
    setForm((current) => draftToFormInput(draft, current))
    setErrors({})
    setMessage('')
    setAiWarnings(draft.warnings)
  }

  function discardDraft() {
    setForm(EMPTY_FORM)
    setErrors({})
    setAiWarnings(null)
  }

  function handleChange(
    e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>,
  ) {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const found = validateRecipeForm(form)
    setErrors(found)
    if (Object.keys(found).length > 0) return

    setSaving(true)
    setMessage('')
    try {
      const created = await createRecipe(toCreatePayload(form))
      onCreated(created)
      setForm(EMPTY_FORM)
      setAiWarnings(null)
      setMessage('Resep berhasil disimpan.')
    } catch {
      setMessage('Gagal menyimpan resep. Cek apakah backend berjalan.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <AiAssist onDraft={applyDraft} />

      {aiWarnings && (
        <div className="draft-notice" role="status">
          <p>
            <b>Ini draf dari AI dan belum disimpan.</b> Periksa setiap isian, ubah bila perlu, lalu
            tekan <b>Simpan resep</b>.
          </p>
          {aiWarnings.length > 0 && (
            <ul>
              {aiWarnings.map((w) => (
                <li key={w}>{w}</li>
              ))}
            </ul>
          )}
          <button type="button" className="btn-secondary" onClick={discardDraft}>
            Buang draf
          </button>
        </div>
      )}

      <form className="form" onSubmit={handleSubmit} noValidate>
        <div className="form-grid">
          <label>
            Nama resep
            <input name="name" value={form.name} onChange={handleChange} />
            {errors.name && <small className="error">{errors.name}</small>}
          </label>
          <label>
            Kategori
            <select name="category" value={form.category} onChange={handleChange}>
              <option>Makanan</option>
              <option>Minuman</option>
              <option>Kue</option>
            </select>
            {errors.category && <small className="error">{errors.category}</small>}
          </label>
          <label>
            Penulis
            <input name="author" value={form.author} onChange={handleChange} />
            {errors.author && <small className="error">{errors.author}</small>}
          </label>
          <label>
            URL gambar (opsional)
            <input name="image" value={form.image} onChange={handleChange} />
            {errors.image && <small className="error">{errors.image}</small>}
          </label>
          <label>
            Durasi (menit)
            <input
              name="duration"
              inputMode="numeric"
              value={form.duration}
              onChange={handleChange}
            />
            {errors.duration && <small className="error">{errors.duration}</small>}
          </label>
          <label>
            Porsi
            <input
              name="servings"
              inputMode="numeric"
              value={form.servings}
              onChange={handleChange}
            />
            {errors.servings && <small className="error">{errors.servings}</small>}
          </label>
          <label>
            Tingkat kesulitan
            <select name="difficulty" value={form.difficulty} onChange={handleChange}>
              {DIFFICULTIES.map((d) => (
                <option key={d}>{d}</option>
              ))}
            </select>
            {errors.difficulty && <small className="error">{errors.difficulty}</small>}
          </label>
        </div>
        <label>
          Deskripsi
          <textarea name="description" rows={2} value={form.description} onChange={handleChange} />
          {errors.description && <small className="error">{errors.description}</small>}
        </label>
        <label>
          Bahan (satu per baris)
          <textarea name="ingredients" rows={4} value={form.ingredients} onChange={handleChange} />
          {errors.ingredients && <small className="error">{errors.ingredients}</small>}
        </label>
        <label>
          Langkah (satu per baris)
          <textarea name="steps" rows={4} value={form.steps} onChange={handleChange} />
          {errors.steps && <small className="error">{errors.steps}</small>}
        </label>
        <button type="submit" disabled={saving}>
          {saving ? 'Menyimpan…' : 'Simpan resep'}
        </button>
        {message && <p className="form-message">{message}</p>}
      </form>
    </>
  )
}
