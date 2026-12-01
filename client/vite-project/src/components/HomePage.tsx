import { useEffect, useState } from 'react'

type Post = {
  id: number
  title: string
  excerpt: string
  imageUrl: string
  author: string
  createdAt: string
}

type HomePageProps = {
  onOpenLogin: () => void
  onOpenRegister: () => void
}

export function HomePage({ onOpenLogin, onOpenRegister }: HomePageProps) {
  const [posts, setPosts] = useState<Post[]>([])
  const [sort, setSort] = useState<'date' | 'author'>('date')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [currentUser, setCurrentUser] = useState<{ email: string } | null>(null)
  const isLoggedIn = Boolean(localStorage.getItem('authToken'))

  useEffect(() => {
    const token = localStorage.getItem('authToken')
    if (!token) {
      setCurrentUser(null)
      return
    }

    let active = true

    async function loadCurrentUser() {
      try {
        const response = await fetch('/api/auth/me', {
          headers: { Authorization: `Bearer ${token}` },
        })

        if (!response.ok) {
          localStorage.removeItem('authToken')
          if (active) setCurrentUser(null)
          return
        }

        const data = await response.json()
        if (active) setCurrentUser(data)
      } catch {
        if (active) setCurrentUser(null)
      }
    }

    loadCurrentUser()
    return () => { active = false }
  }, [])

  useEffect(() => {
    let active = true

    async function loadPosts() {
      setLoading(true)
      setError('')

      try {
        const response = await fetch(`/api/posts?sort=${sort}`)
        if (!response.ok) throw new Error('Nie udało się pobrać wpisów')
        const data = await response.json()
        if (active) setPosts(data)
      } catch (requestError) {
        if (active) {
          setError(requestError instanceof Error ? requestError.message : 'Wystąpił błąd')
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    loadPosts()
    return () => { active = false }
  }, [sort])

  function logout() {
    localStorage.removeItem('authToken')
    window.location.reload()
  }

  return (
    <main className="home-page">
      <nav className="blog-nav" aria-label="Główna nawigacja">
        <button className="blog-logo" type="button" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
          Blog
        </button>

        <div className="blog-nav-actions">
          {isLoggedIn ? (
            <button className="nav-button nav-button-light" type="button" onClick={logout}>Wyloguj</button>
          ) : (
            <>
              <button className="nav-button nav-button-light" type="button" onClick={onOpenLogin}>Zaloguj</button>
              <button className="nav-button nav-button-primary" type="button" onClick={onOpenRegister}>Zarejestruj się</button>
            </>
          )}
        </div>
      </nav>

      <header className="blog-hero">
        <p className="blog-eyebrow">Wiedza · Inspiracje · Historie</p>
        <h1>Wszystko, co warto przeczytać</h1>
        <p>Świeże wpisy o życiu, designie, podróżach i codziennych rytuałach.</p>
      </header>

      <section className="posts-section" aria-label="Wpisy na blogu">
        <div className="posts-toolbar">
          <h2>Najświeższe wpisy</h2>
          <label className="sort-control">
            <span>Sortuj:</span>
            <select value={sort} onChange={(event) => setSort(event.target.value as 'date' | 'author')}>
              <option value="date">Według daty</option>
              <option value="author">Według autora</option>
            </select>
          </label>
        </div>

        {loading && <p className="posts-state">Ładowanie wpisów…</p>}
        {error && <p className="posts-state posts-error" role="alert">{error}</p>}

        {!loading && !error && (
          <div className="posts-grid">
            {posts.map((post) => (
              <article className="post-card" key={post.id}>
                <div className="post-image-wrap">
                  <img className="post-image" src={post.imageUrl} alt="" />
                </div>
                <div className="post-content">
                  <p className="post-author">{post.author}</p>
                  <h3>{post.title}</h3>
                  <p className="post-excerpt">{post.excerpt}</p>
                  <time dateTime={post.createdAt}>{new Date(post.createdAt).toLocaleDateString('pl-PL')}</time>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <footer className="blog-footer">
        {currentUser ? (
          <p>Jesteś zalogowany jako: <strong>{currentUser.email}</strong></p>
        ) : (
          <p>Nie jesteś zalogowany.</p>
        )}
      </footer>
    </main>
  )
}
