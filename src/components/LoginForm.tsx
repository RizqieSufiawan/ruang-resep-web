import { useState, type FormEvent } from 'react'
import { login } from '../api'

interface Props {
  onLoggedIn: (token: string) => void
}

export default function LoginForm({ onLoggedIn }: Props) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      onLoggedIn(await login(username.trim(), password))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login gagal.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <form className="login" onSubmit={handleSubmit}>
      <p className="ai-hint">Login dulu untuk memakai fitur AI.</p>
      <div className="login-row">
        <input
          placeholder="Username"
          aria-label="Username"
          autoComplete="username"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
        />
        <input
          type="password"
          placeholder="Password"
          aria-label="Password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <button type="submit" disabled={loading}>
          {loading ? 'Masuk…' : 'Login'}
        </button>
      </div>
      {error && <small className="error">{error}</small>}
    </form>
  )
}
