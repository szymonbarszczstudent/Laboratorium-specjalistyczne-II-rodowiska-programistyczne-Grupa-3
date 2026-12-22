export type Profile = {
  id: number
  email: string
  displayName: string | null
  avatar: string | null
  role: 'user' | 'admin'
  createdAt: string
}

export type Quote = {
  id: number
  content: string
  createdAt: string
  author: { id: number; name: string; avatar: string | null }
}

export type Post = {
  id: number
  title: string
  excerpt: string
  content: string
  imageUrl: string
  author: string
  authorId: number | null
  category: string
  tags: string[]
  score: number
  myVote: number
  canEdit: boolean
  editableUntil: string | null
  createdAt: string
}

export type PublicProfile = {
  id: number
  name: string
  avatar: string | null
  createdAt: string
  posts: { id: number; title: string; excerpt: string; createdAt: string; canEdit: boolean }[]
  quotes: Quote[]
}

// Żądanie do API z tokenem; błąd serwera zamienia na wyjątek z czytelnym komunikatem
export async function api<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const token = localStorage.getItem('authToken')
  const response = await fetch(`/api${path}`, {
    method,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  })

  if (response.status === 401 && token) {
    localStorage.removeItem('authToken')
    window.dispatchEvent(new Event('session-expired'))
    throw new Error('Sesja wygasła, zaloguj się ponownie')
  }

  const data = response.status === 204 ? null : await response.json().catch(() => null)
  if (!response.ok) throw new Error(data?.error ?? 'Nie udało się wykonać operacji')
  return data as T
}

export function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Wystąpił nieoczekiwany błąd'
}

// Nazwa widoczna dla właściciela konta (nigdy w publicznych listach)
export function ownName(profile: Profile) {
  return profile.displayName ?? profile.email.split('@')[0]
}

// Wysyła plik (obrazek, GIF, film) na serwer i zwraca jego adres
export async function uploadFile(file: File): Promise<string> {
  const token = localStorage.getItem('authToken')
  const response = await fetch('/api/uploads', {
    method: 'POST',
    headers: { 'Content-Type': file.type, ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: file,
  })
  const data = await response.json().catch(() => null)
  if (!response.ok) throw new Error(data?.error ?? 'Nie udało się wysłać pliku')
  return data.url as string
}
