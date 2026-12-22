import { useEffect, useState } from 'react'
import { api, errorMessage } from '../api'

type ManagedUser = {
  id: number
  email: string
  displayName: string | null
  role: 'user' | 'admin'
  createdAt: string
}

type ManagedEntry = {
  id: number
  title: string
  createdAt: string
}

export function AdminPage() {
  const [users, setUsers] = useState<ManagedUser[]>([])
  const [entries, setEntries] = useState<ManagedEntry[]>([])
  const [name, setName] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  async function loadUsers() {
    try {
      setUsers(await api<ManagedUser[]>('/admin/users'))
    } catch (requestError) {
      setError(errorMessage(requestError))
    }
  }

  async function loadEntries() {
    try {
      setEntries(await api<ManagedEntry[]>('/admin/entries'))
    } catch (requestError) {
      setError(errorMessage(requestError))
    }
  }

  useEffect(() => {
    void loadUsers()
    void loadEntries()
  }, [])

  async function createAdmin(event: React.FormEvent) {
    event.preventDefault()
    setError('')
    setMessage('')
    try {
      await api('/admin/admins', 'POST', { name, password })
      setName('')
      setPassword('')
      setMessage('Administrator został utworzony.')
      await loadUsers()
    } catch (requestError) {
      setError(errorMessage(requestError))
    }
  }

  async function deleteUsers() {
    if (!window.confirm('Usunąć wszystkich użytkowników (poza administratorami)?')) return
    try {
      const result = await api<{ deleted: number }>('/admin/users', 'DELETE')
      setMessage(`Usunięto użytkowników: ${result.deleted}.`)
      await loadUsers()
    } catch (requestError) {
      setError(errorMessage(requestError))
    }
  }

  async function deleteEntries() {
    if (!window.confirm('Usunąć wszystkie wpisy i cytaty?')) return
    try {
      await api('/admin/entries', 'DELETE')
      setMessage('Wszystkie wpisy i cytaty zostały usunięte.')
      await loadEntries()
    } catch (requestError) {
      setError(errorMessage(requestError))
    }
  }

  async function deleteUser(id: number) {
    if (!window.confirm('Usunąć tego użytkownika?')) return
    try {
      await api(`/admin/users/${id}`, 'DELETE')
      setMessage('Użytkownik został usunięty.')
      await loadUsers()
      await loadEntries()
    } catch (requestError) {
      setError(errorMessage(requestError))
    }
  }

  async function deleteEntry(id: number) {
    if (!window.confirm('Usunąć ten wpis?')) return
    try {
      await api(`/admin/entries/${id}`, 'DELETE')
      setMessage('Wpis został usunięty.')
      await loadEntries()
    } catch (requestError) {
      setError(errorMessage(requestError))
    }
  }

  return (
    <section className="settings-page">
      <h1>Panel administratora</h1>
      {error && <p className="form-message form-error">{error}</p>}
      {message && <p className="form-message form-success">{message}</p>}

      <h2>Użytkownicy</h2>
      <ul>
        {users.map((user) => (
          <li key={user.id}>
            {user.displayName || user.email} — {user.role === 'admin' ? 'administrator' : 'użytkownik'}
            {user.role !== 'admin' && (
              <button type="button" onClick={() => void deleteUser(user.id)}>Usuń użytkownika</button>
            )}
          </li>
        ))}
      </ul>
      <button type="button" onClick={deleteUsers}>Usuń wszystkich użytkowników</button>

      <h2>Wpisy</h2>
      <ul>
        {entries.map((entry) => (
          <li key={entry.id}>
            {entry.title}
            <button type="button" onClick={() => void deleteEntry(entry.id)}>Usuń wpis</button>
          </li>
        ))}
      </ul>
      <button type="button" onClick={deleteEntries}>Usuń wszystkie wpisy i cytaty</button>

      <h2>Utwórz administratora</h2>
      <form onSubmit={createAdmin}>
        <label htmlFor="admin-name">Nazwa</label>
        <input id="admin-name" value={name} onChange={(event) => setName(event.target.value)} required />
        <label htmlFor="admin-password">Hasło</label>
        <input id="admin-password" type="password" value={password} onChange={(event) => setPassword(event.target.value)} required />
        <button type="submit">Utwórz administratora</button>
      </form>
    </section>
  )
}
