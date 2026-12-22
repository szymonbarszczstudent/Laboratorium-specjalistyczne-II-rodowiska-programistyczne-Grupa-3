import { useCallback, useEffect, useState } from 'react'
import { Navigate, Route, Routes, useNavigate } from 'react-router'
import './App.css'
import { api } from './api'
import type { Profile } from './api'
import { Header } from './components/Header'
import { HomePage } from './components/HomePage'
import { LoginForm } from './components/LoginForm'
import { Modal } from './components/Modal'
import { RegisterForm } from './components/RegisterForm'
import { NewPostPage } from './pages/NewPostPage'
import { PostPage } from './pages/PostPage'
import { ProfilePage } from './pages/ProfilePage'
import { UserPage } from './pages/UserPage'
import { SettingsPage } from './pages/SettingsPage'
import { AdminPage } from './pages/AdminPage'

function App() {
  const [dialog, setDialog] = useState<'register' | 'login' | null>(null)
  const [isLoggedIn, setIsLoggedIn] = useState(() => Boolean(localStorage.getItem('authToken')))
  const [user, setUser] = useState<Profile | null>(null)
  const [loadError, setLoadError] = useState(false)
  const navigate = useNavigate()

  const endSession = useCallback(() => {
    localStorage.removeItem('authToken')
    setIsLoggedIn(false)
    setUser(null)
  }, [])

  useEffect(() => {
    window.addEventListener('session-expired', endSession)
    return () => window.removeEventListener('session-expired', endSession)
  }, [endSession])

  useEffect(() => {
    if (!isLoggedIn) return
    let active = true
    api<Profile>('/auth/me')
      .then((profile) => { if (active) { setUser(profile); setLoadError(false) } })
      .catch(() => { if (active) setLoadError(true) })
    return () => { active = false }
  }, [isLoggedIn])

  function logout() {
    endSession()
    navigate('/')
  }

  // Strony konta są dostępne tylko po zalogowaniu
  function accountPage(render: (profile: Profile) => React.ReactNode) {
    if (!isLoggedIn) return <Navigate to="/" replace />
    if (user) return render(user)
    return <p className="posts-state">{loadError ? 'Nie udało się pobrać danych konta.' : 'Ładowanie…'}</p>
  }

  return (
    <main className="home-page">
      <Header
        isLoggedIn={isLoggedIn}
        user={user}
        onOpenLogin={() => setDialog('login')}
        onOpenRegister={() => setDialog('register')}
        onLogout={logout}
      />

      <Routes>
        <Route path="/" element={<HomePage isLoggedIn={isLoggedIn} onRequireLogin={() => setDialog('login')} />} />
        <Route path="/profil" element={accountPage((profile) => <ProfilePage user={profile} />)} />
        <Route path="/nowy-wpis" element={accountPage(() => <NewPostPage />)} />
        <Route path="/wpis/:id/edytuj" element={accountPage(() => <NewPostPage />)} />
        <Route path="/wpis/:id" element={<PostPage isLoggedIn={isLoggedIn} currentUser={user} onRequireLogin={() => setDialog('login')} />} />
        <Route path="/uzytkownik/:id" element={<UserPage currentUser={user} />} />
        <Route path="/ustawienia" element={accountPage((profile) => <SettingsPage user={profile} onUserChange={setUser} />)} />
        <Route path="/admin" element={accountPage((profile) =>
          profile.role === 'admin' ? <AdminPage /> : <Navigate to="/" replace />
        )} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      <footer className="blog-footer">
        {user ? (
          <p>Jesteś zalogowany jako: <strong>{user.email}</strong></p>
        ) : (
          <p>Nie jesteś zalogowany.</p>
        )}
      </footer>

      {dialog && (
        <Modal labelledBy={`${dialog}-title`} onClose={() => setDialog(null)}>
          {dialog === 'login' ? (
            <LoginForm
              onSwitchToRegister={() => setDialog('register')}
              onLoginSuccess={() => { setIsLoggedIn(true); setDialog(null) }}
            />
          ) : (
            <RegisterForm onSwitchToLogin={() => setDialog('login')} />
          )}
        </Modal>
      )}
    </main>
  )
}

export default App
