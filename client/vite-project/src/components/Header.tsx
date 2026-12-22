import { Link } from 'react-router'
import { ownName } from '../api'
import type { Profile } from '../api'
import { Avatar } from './Avatar'
import { ThemeToggle } from './ThemeToggle'

type HeaderProps = {
  isLoggedIn: boolean
  user: Profile | null
  onOpenLogin: () => void
  onOpenRegister: () => void
  onLogout: () => void
}

export function Header({ isLoggedIn, user, onOpenLogin, onOpenRegister, onLogout }: HeaderProps) {
  return (
    <nav className="blog-nav" aria-label="Główna nawigacja">
      <Link className="blog-logo" to="/" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
        Blog
      </Link>

      <div className="blog-nav-actions">
        {user && (
          <p className="user-greeting">
            <span className="greeting-word">Witaj!</span>
            <Link className="text-button user-name" to="/profil" title="Twój profil">{ownName(user)}</Link>
            <Link to="/profil" aria-label="Twój profil" tabIndex={-1}>
              <Avatar src={user.avatar} name={ownName(user)} size={32} />
            </Link>
          </p>
        )}
        <ThemeToggle />
        {isLoggedIn ? (
          <>
            {user?.role === 'admin' && <Link className="nav-button nav-button-light" to="/admin">Panel admina</Link>}
            <button className="nav-button nav-button-light" type="button" onClick={onLogout}>Wyloguj</button>
          </>
        ) : (
          <>
            <button className="nav-button nav-button-light" type="button" onClick={onOpenLogin}>Zaloguj</button>
            <button className="nav-button nav-button-primary" type="button" onClick={onOpenRegister}>Zarejestruj się</button>
          </>
        )}
      </div>
    </nav>
  )
}
