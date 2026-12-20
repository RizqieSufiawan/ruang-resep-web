import type { Recipe } from './lib/recipeUtils'

// Alamat backend diambil dari env Vite; default ke backend lokal.
export const API_URL = (import.meta.env.VITE_API_URL ?? 'http://localhost:3000').replace(/\/$/, '')

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...init?.headers },
  })
  if (!res.ok) {
    throw new Error(`Request gagal (${res.status})`)
  }
  return (await res.json()) as T
}

export function getRecipes(): Promise<Recipe[]> {
  return request<Recipe[]>('/recipes')
}

export function createRecipe(body: unknown): Promise<Recipe> {
  return request<Recipe>('/recipes', { method: 'POST', body: JSON.stringify(body) })
}
