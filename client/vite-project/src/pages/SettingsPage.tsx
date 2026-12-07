import { useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import { Link } from 'react-router'
import { api, errorMessage, ownName } from '../api'
import type { Profile } from '../api'
import { Avatar } from '../components/Avatar'
import { resizeImage } from '../resizeImage'

type SettingsPageProps = {
  user: Profile
  onUserChange: (user: Profile) => void
}

type Status = { type: 'error' | 'success'; text: string } | null

function Message({ status }: { status: Status }) {
  if (!status) return null
  return (
    <div className={`form-message form-${status.type}`} role={status.type === 'error' ? 'alert' : 'status'}>
      {status.text}
    </div>
  )
}

export function SettingsPage({ user, onUserChange }: SettingsPageProps) {
  const [displayName, setDisplayName] = useState(user.displayName ?? '')
  const [avatarStatus, setAvatarStatus] = useState<Status>(null)
  const [nameStatus, setNameStatus] = useState<Status>(null)
  const [passwordStatus, setPasswordStatus] = useState<Status>(null)
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  async function saveProfile(changes: Partial<Profile>, setStatus: (status: Status) => void) {
    setStatus(null)
    try {
      onUserChange(await api<Profile>('/users/me', 'PATCH', changes))
      setStatus({ type: 'success', text: 'Zapisano.' })
    } catch (error) {
      setStatus({ type: 'error', text: errorMessage(error) })
    }
  }

  async function changeAvatar(event: ChangeEvent<HTMLInputElement>) {
    const input = event.target
    const file = input.files?.[0]
    if (!file) return
    try {
      await saveProfile({ avatar: await resizeImage(file) }, setAvatarStatus)
    } catch {
      setAvatarStatus({ type: 'error', text: 'Nie udało się odczytać obrazka. Wybierz plik JPG, PNG lub WebP.' })
    }
    input.value = '' // pozwala wybrać ten sam plik ponownie
  }

  function saveName(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    saveProfile({ displayName: displayName.trim() || null }, setNameStatus)
  }

  async function changePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setPasswordStatus(null)
    if (newPassword !== confirmPassword) {
      setPasswordStatus({ type: 'error', text: 'Nowe hasła muszą być takie same' })
      return
    }
    try {
      await api('/users/me/password', 'PUT', { currentPassword, newPassword })
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      setPasswordStatus({ type: 'success', text: 'Hasło zostało zmienione.' })
    } catch (error) {
      setPasswordStatus({ type: 'error', text: errorMessage(error) })
    }
  }

  return (
    <div className="account-page">
      <Link className="text-button back-link" to="/profil">← Wróć do profilu</Link>
      <h1>Ustawienia konta</h1>

      <section className="panel">
        <h2>Avatar</h2>
        <div className="avatar-row">
          <Avatar src={user.avatar} name={ownName(user)} size={80} />
          <label className="nav-button nav-button-light file-button">
            Wybierz plik
            <input className="visually-hidden" type="file" accept="image/png,image/jpeg,image/webp" onChange={changeAvatar} />
          </label>
          {user.avatar && (
            <button className="text-button" type="button" onClick={() => saveProfile({ avatar: null }, setAvatarStatus)}>
              Usuń avatar
            </button>
          )}
        </div>
        <Message status={avatarStatus} />
      </section>

      <section className="panel">
        <h2>Nazwa użytkownika</h2>
        <form className="register-form" onSubmit={saveName}>
          <label htmlFor="display-name">Nazwa (2–40 znaków)</label>
          <input
            id="display-name"
            minLength={2}
            maxLength={40}
            placeholder={ownName(user)}
            value={displayName}
            onChange={(event) => setDisplayName(event.target.value)}
          />
          <Message status={nameStatus} />
          <button className="register-button" type="submit">Zapisz nazwę</button>
        </form>
      </section>

      <section className="panel">
        <h2>Zmiana hasła</h2>
        <form className="register-form" onSubmit={changePassword}>
          <label htmlFor="current-password">Obecne hasło</label>
          <input id="current-password" type="password" autoComplete="current-password" required
            value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} />
          <label htmlFor="new-password">Nowe hasło</label>
          <input id="new-password" type="password" autoComplete="new-password" minLength={8} maxLength={72} required
            value={newPassword} onChange={(event) => setNewPassword(event.target.value)} />
          <label htmlFor="repeat-password">Powtórz nowe hasło</label>
          <input id="repeat-password" type="password" autoComplete="new-password" minLength={8} maxLength={72} required
            value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} />
          <Message status={passwordStatus} />
          <button className="register-button" type="submit">Zmień hasło</button>
        </form>
      </section>
    </div>
  )
}
