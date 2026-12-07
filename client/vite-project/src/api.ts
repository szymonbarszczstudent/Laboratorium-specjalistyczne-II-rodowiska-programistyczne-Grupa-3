export type Profile = {
  id: number
  email: string
  displayName: string | null
  avatar: string | null
  createdAt: string
}

export type Quote = {
  id: number
  content: string
  createdAt: string
  author: { id: number; name: string; avatar: string | null }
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
