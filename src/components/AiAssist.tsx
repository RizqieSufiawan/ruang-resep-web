import { useState } from 'react'
import { ApiError, loadToken, parseRecipeWithAi, saveToken } from '../api'
import type { RecipeDraft } from '../lib/recipeUtils'
import LoginForm from './LoginForm'

interface Props {
  onDraft: (draft: RecipeDraft) => void
}

const MAX_LENGTH = 3000

// Panel "Isi otomatis dengan AI": mengubah teks resep bebas menjadi DRAF isi form.
// Panel ini tidak pernah menyimpan resep; penyimpanan tetap lewat tombol "Simpan resep".
export default function AiAssist({ onDraft }: Props) {
  const [token, setToken] = useState<string | null>(loadToken)
  const [text, setText] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  function handleLoggedIn(newToken: string) {
    saveToken(newToken)
    setToken(newToken)
  }

  function handleLogout() {
    saveToken(null)
    setToken(null)
  }

  async function handleGenerate() {
    if (!token) return
    setError('')
    if (text.trim().length < 20) {
      setError('Tulis atau tempel teks resep minimal 20 karakter.')
      return
    }
    setLoading(true)
    try {
      onDraft(await parseRecipeWithAi(text, token))
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        handleLogout()
      }
      setError(err instanceof Error ? err.message : 'Fitur AI gagal dijalankan.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="ai-panel">
      <div className="ai-header">
        <h3>✨ Isi otomatis dengan AI</h3>
        {token && (
          <button type="button" className="btn-link" onClick={handleLogout}>
            Logout
          </button>
        )}
      </div>

      {!token ? (
        <LoginForm onLoggedIn={handleLoggedIn} />
      ) : (
        <>
          <p className="ai-hint">
            Tempel resep dalam bentuk teks bebas (misalnya dari chat). AI hanya membuat draf isi
            form di bawah; resep belum tersimpan sampai kamu menekan <b>Simpan resep</b>.
          </p>
          <textarea
            rows={5}
            maxLength={MAX_LENGTH}
            aria-label="Teks resep untuk AI"
            placeholder="Contoh: Nasi goreng buat 2 orang, masak 20 menit. Bahan: 2 piring nasi, 2 telur, kecap. Cara: tumis bawang, masukkan telur, lalu nasi dan kecap."
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          <div className="ai-actions">
            <small className="ai-count">
              {text.length}/{MAX_LENGTH}
            </small>
            <button type="button" onClick={handleGenerate} disabled={loading}>
              {loading ? 'AI sedang membaca…' : 'Buat draf dengan AI'}
            </button>
          </div>
        </>
      )}
      {error && <p className="ai-error">{error}</p>}
    </section>
  )
}
