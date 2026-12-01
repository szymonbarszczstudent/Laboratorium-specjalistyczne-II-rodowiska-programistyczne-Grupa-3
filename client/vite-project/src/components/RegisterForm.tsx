import { useState } from 'react'
import type { FormEvent } from 'react'

const API_URL = '/api/auth/register'

type RegisterFormProps = {
  onSwitchToLogin: () => void
}

export function RegisterForm({ onSwitchToLogin }: RegisterFormProps) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setSuccess(false)

    if (password !== confirmPassword) {
      setError('Hasła muszą być takie same')
      return
    }

    if (password.length < 8) {
      setError('Hasło musi mieć co najmniej 8 znaków')
      return
    }

    setIsLoading(true)

    try {
      const response = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })

      const data = await response.json().catch(() => null)

      if (!response.ok) {
        throw new Error(data?.error ?? 'Nie udało się utworzyć konta')
      }

      setSuccess(true)
      setEmail('')
      setPassword('')
      setConfirmPassword('')
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Wystąpił nieoczekiwany błąd')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <main className="register-page">
      <section className="register-card" aria-labelledby="register-title">
        <div className="register-brand" aria-hidden="true">
          <span>Blog</span>
        </div>

        <header className="register-header">
          <p className="register-kicker">Blog</p>
          <h1 id="register-title">Utwórz konto</h1>
          <p>Wypełnij formularz, aby rozpocząć.</p>
        </header>

        <form className="register-form" onSubmit={handleSubmit}>
          <label htmlFor="email">Adres e-mail</label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="jan.kowalski@example.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />

          <label htmlFor="password">Hasło</label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="new-password"
            placeholder="Minimum 8 znaków"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            minLength={8}
            maxLength={72}
            required
          />

          <label htmlFor="confirm-password">Powtórz hasło</label>
          <input
            id="confirm-password"
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            placeholder="Powtórz swoje hasło"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            minLength={8}
            maxLength={72}
            required
          />

          {error && <div className="form-message form-error" role="alert">{error}</div>}
          {success && (
            <div className="form-message form-success" role="status">
              Konto zostało utworzone. Możesz się teraz zalogować.
            </div>
          )}

          <button className="register-button" type="submit" disabled={isLoading}>
            {isLoading ? 'Tworzenie konta…' : 'Zarejestruj się'}
          </button>
        </form>

        <p className="register-footer">
          Masz już konto?{' '}
          <button className="text-button" type="button" onClick={onSwitchToLogin}>
            Zaloguj się
          </button>
        </p>
      </section>
    </main>
  )
}
