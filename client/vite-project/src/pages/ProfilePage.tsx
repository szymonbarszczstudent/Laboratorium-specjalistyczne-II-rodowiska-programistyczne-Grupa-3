import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router'
import { api, errorMessage, ownName } from '../api'
import type { Profile, PublicProfile, Quote } from '../api'
import { Avatar } from '../components/Avatar'
import { QuoteList } from '../components/QuoteList'

const MAX_LENGTH = 300

export function ProfilePage({ user }: { user: Profile }) {
  const [quotes, setQuotes] = useState<Quote[] | null>(null)
  const [posts, setPosts] = useState<PublicProfile['posts'] | null>(null)
  const [content, setContent] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    api<Quote[]>('/quotes/mine')
      .then((data) => { if (active) setQuotes(data) })
      .catch((requestError) => { if (active) setError(errorMessage(requestError)) })
    return () => { active = false }
  }, [user.displayName, user.avatar])

  useEffect(() => {
    let active = true
    api<PublicProfile>(`/users/${user.id}`)
      .then((data) => { if (active) setPosts(data.posts) })
      .catch((requestError) => { if (active) setError(errorMessage(requestError)) })
    return () => { active = false }
  }, [user.id])

  async function deletePost(id: number) {
    if (!window.confirm('Usunąć ten wpis? Tej operacji nie można cofnąć.')) return
    setError('')
    try {
      await api(`/posts/${id}`, 'DELETE')
      setPosts((current) => (current ?? []).filter((post) => post.id !== id))
    } catch (requestError) {
      setError(errorMessage(requestError))
    }
  }

  async function addQuote(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setSaving(true)
    try {
      const quote = await api<Quote>('/quotes', 'POST', { content })
      setQuotes((current) => [quote, ...(current ?? [])])
      setContent('')
    } catch (requestError) {
      setError(errorMessage(requestError))
    } finally {
      setSaving(false)
    }
  }

  async function deleteQuote(quote: Quote) {
    if (!window.confirm('Usunąć ten cytat?')) return
    setError('')
    try {
      await api(`/quotes/${quote.id}`, 'DELETE')
      setQuotes((current) => (current ?? []).filter((item) => item.id !== quote.id))
    } catch (requestError) {
      setError(errorMessage(requestError))
    }
  }

  return (
    <div className="account-page">
      <section className="panel profile-header">
        <Avatar src={user.avatar} name={ownName(user)} size={96} />
        <div className="profile-info">
          <h1>{ownName(user)}</h1>
          <p>
            Na blogu od {new Date(user.createdAt).toLocaleDateString('pl-PL')}
            {posts && <> · Wpisy: {posts.length}</>}
            {quotes && <> · Cytaty: {quotes.length}</>}
          </p>
          {!user.displayName && (
            <p>Publicznie widnieje „Użytkownik #{user.id}” — nazwę ustawisz w ustawieniach.</p>
          )}
        </div>
        <Link className="nav-button nav-button-light" to="/ustawienia">Ustawienia</Link>
      </section>

      <section>
        <div className="posts-toolbar-actions">
          <h2>Twoje wpisy</h2>
          <Link className="nav-button nav-button-primary" to="/nowy-wpis">Dodaj wpis</Link>
        </div>
        {posts === null && !error && <p className="posts-state">Ładowanie…</p>}
        {posts?.length === 0 && <p className="posts-state">Nie masz jeszcze żadnych wpisów.</p>}
        <ul className="user-posts">
          {posts?.map((post) => (
            <li key={post.id}>
              <Link className="user-post-title" to={`/wpis/${post.id}`}>{post.title}</Link>
              <time dateTime={post.createdAt}>{new Date(post.createdAt).toLocaleDateString('pl-PL')}</time>
              {post.canEdit && (
                <span className="user-post-actions">
                  <Link className="text-button" to={`/wpis/${post.id}/edytuj`}>Edytuj</Link>
                  <button className="text-button" type="button" onClick={() => deletePost(post.id)}>Usuń</button>
                </span>
              )}
            </li>
          ))}
        </ul>
        <p className="char-count">Wpis można edytować i usunąć przez 24 godziny od publikacji.</p>
      </section>

      <section className="panel">
        <h2>Dodaj cytat</h2>
        <form className="register-form" onSubmit={addQuote}>
          <label htmlFor="quote-content">Treść (widoczna dla wszystkich)</label>
          <textarea
            id="quote-content"
            rows={3}
            maxLength={MAX_LENGTH}
            placeholder="Co chcesz przekazać?"
            value={content}
            onChange={(event) => setContent(event.target.value)}
            required
          />
          <p className="char-count">{content.length}/{MAX_LENGTH}</p>
          {error && <div className="form-message form-error" role="alert">{error}</div>}
          <button className="register-button" type="submit" disabled={saving || !content.trim()}>
            {saving ? 'Dodawanie…' : 'Opublikuj'}
          </button>
        </form>
      </section>

      <section>
        <h2>Twoje cytaty</h2>
        {quotes === null && !error && <p className="posts-state">Ładowanie…</p>}
        {quotes?.length === 0 && <p className="posts-state">Nie masz jeszcze żadnych cytatów.</p>}
        {quotes && <QuoteList quotes={quotes} onDelete={deleteQuote} />}
      </section>
    </div>
  )
}
