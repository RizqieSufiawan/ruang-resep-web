import type { Recipe, RecipeDraft } from './lib/recipeUtils'

// Alamat backend diambil dari env Vite; default ke backend lokal.
// Frontend tidak pernah memegang API key AI: semua panggilan AI lewat backend.
export const API_URL = (import.meta.env.VITE_API_URL ?? 'http://localhost:3001').replace(/\/$/, '')

// Error dari backend, membawa status HTTP dan pesan yang bisa ditampilkan ke pengguna.
export class ApiError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

async function readMessage(res: Response): Promise<string> {
  try {
    const body: unknown = await res.json()
    if (body && typeof body === 'object' && 'message' in body) {
      const message = (body as { message: unknown }).message
      if (Array.isArray(message)) return message.join(' ')
      if (typeof message === 'string') return message
    }
  } catch {
    // body bukan JSON
  }
  return `Request gagal (${res.status})`
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response
  try {
    res = await fetch(`${API_URL}${path}`, {
      ...init,
      headers: { 'Content-Type': 'application/json', ...init?.headers },
    })
  } catch {
    throw new ApiError(0, 'Tidak bisa terhubung ke server. Pastikan backend berjalan.')
  }
  if (!res.ok) {
    throw new ApiError(res.status, await readMessage(res))
  }
  return (await res.json()) as T
}

export function getRecipes(): Promise<Recipe[]> {
  return request<Recipe[]>('/recipes')
}

export function createRecipe(body: unknown): Promise<Recipe> {
  return request<Recipe>('/recipes', { method: 'POST', body: JSON.stringify(body) })
}

export async function login(username: string, password: string): Promise<string> {
  const res = await request<{ access_token: string }>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  })
  return res.access_token
}

export function parseRecipeWithAi(text: string, token: string): Promise<RecipeDraft> {
  return request<RecipeDraft>('/ai/parse-recipe', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify({ text }),
  })
}

// Token disimpan di sessionStorage: hilang saat tab ditutup.
const TOKEN_KEY = 'ruang-resep-token'

export function loadToken(): string | null {
  try {
    return sessionStorage.getItem(TOKEN_KEY)
  } catch {
    return null
  }
}

export function saveToken(token: string | null): void {
  try {
    if (token) sessionStorage.setItem(TOKEN_KEY, token)
    else sessionStorage.removeItem(TOKEN_KEY)
  } catch {
    // storage tidak tersedia; token hanya hidup di memori
  }
}
