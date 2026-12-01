import { useState } from 'react'
import type { FormEvent } from 'react'

const API_URL = '/api/auth/login'

type LoginFormProps = {
  onSwitchToRegister: () => void
  onLoginSuccess: () => void
}

export function LoginForm({ onSwitchToRegister, onLoginSuccess }: LoginFormProps) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setSuccess(false)
    setIsLoading(true)

    try {
      const response = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })

      const data = await response.json().catch(() => null)

      if (!response.ok) {
        throw new Error(data?.error ?? 'Nie udało się zalogować')
      }

      localStorage.setItem('authToken', data.token)
      setSuccess(true)
      window.setTimeout(onLoginSuccess, 500)
      setPassword('')
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Wystąpił nieoczekiwany błąd')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <main className="register-page">
      <section className="register-card" aria-labelledby="login-title">
        <div className="register-brand" aria-hidden="true">
          <span>Blog</span>
        </div>

        <header className="register-header">
          <p className="register-kicker">Blog</p>
          <h1 id="login-title">Zaloguj się</h1>
          <p>Wpisz dane swojego konta.</p>
        </header>

        <form className="register-form" onSubmit={handleSubmit}>
          <label htmlFor="login-email">Adres e-mail</label>
          <input
            id="login-email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="jan.kowalski@example.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />

          <label htmlFor="login-password">Hasło</label>
          <input
            id="login-password"
            name="password"
            type="password"
            autoComplete="current-password"
            placeholder="Wprowadź hasło"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />

          {error && <div className="form-message form-error" role="alert">{error}</div>}
          {success && (
            <div className="form-message form-success" role="status">
              Zalogowano pomyślnie.
            </div>
          )}

          <button className="register-button" type="submit" disabled={isLoading}>
            {isLoading ? 'Logowanie…' : 'Zaloguj się'}
          </button>
        </form>

        <p className="register-footer">
          Nie masz konta?{' '}
          <button className="text-button" type="button" onClick={onSwitchToRegister}>
            Zarejestruj się
          </button>
        </p>
      </section>
    </main>
  )
}
