import { useEffect, useState } from 'react'

// Mengembalikan `value` hanya setelah pengguna berhenti mengubahnya selama `delay` ms.
// Dipakai supaya filter tidak dijalankan di setiap ketikan.
export function useDebounce<T>(value: T, delay = 300): T {
  const [debounced, setDebounced] = useState(value)

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(timer)
  }, [value, delay])

  return debounced
}
