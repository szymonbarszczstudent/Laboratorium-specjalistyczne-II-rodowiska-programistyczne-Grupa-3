import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { api, errorMessage } from '../api'
import type { Post, Quote } from '../api'
import { VoteBox } from './VoteBox'
import { QuoteList } from './QuoteList'

type Sort = 'date' | 'author' | 'best' | 'category' | 'tag'
type Period = 'all' | '12' | '24' | '48' | '168' | 'custom'

const HOUR = 3_600_000

export function HomePage({ isLoggedIn, onRequireLogin }: { isLoggedIn: boolean; onRequireLogin: () => void }) {
  const [posts, setPosts] = useState<Post[]>([])
  const [sort, setSort] = useState<Sort>('date')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [period, setPeriod] = useState<Period>('all')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [tagFilter, setTagFilter] = useState('')
  const navigate = useNavigate()
  const [quotes, setQuotes] = useState<Quote[]>([])

  useEffect(() => {
    let active = true
    // Gdy cytatów nie da się pobrać, sekcja po prostu się nie pojawia
    api<Quote[]>('/quotes')
      .then((data) => { if (active) setQuotes(data) })
      .catch(() => {})
    return () => { active = false }
  }, [])

  useEffect(() => {
    let active = true

    async function loadPosts() {
      setLoading(true)
      setError('')

      try {
        const params = new URLSearchParams({ sort })
        if (categoryFilter) params.set('category', categoryFilter)
        if (tagFilter) params.set('tag', tagFilter)
        if (period === 'custom') {
          if (dateFrom) params.set('from', new Date(`${dateFrom}T00:00:00`).toISOString())
          if (dateTo) params.set('to', new Date(`${dateTo}T23:59:59.999`).toISOString())
        } else if (period !== 'all') {
          params.set('from', new Date(Date.now() - Number(period) * HOUR).toISOString())
        }
        const data = await api<Post[]>(`/posts?${params}`)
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
  }, [sort, period, dateFrom, dateTo, categoryFilter, tagFilter, isLoggedIn])

  const categories = [...new Set(posts.map((post) => post.category).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'pl'))
  const tags = [...new Set(posts.flatMap((post) => post.tags))].sort((a, b) => a.localeCompare(b, 'pl'))

  async function vote(post: Post, value: 1 | -1) {
    if (!isLoggedIn) { onRequireLogin(); return }
    const next = post.myVote === value ? 0 : value // ponowne kliknięcie cofa ocenę
    try {
      const result = await api<{ score: number; myVote: number }>(`/posts/${post.id}/vote`, 'POST', { value: next })
      setPosts((current) => current.map((item) => (item.id === post.id ? { ...item, ...result } : item)))
    } catch (requestError) {
      setError(errorMessage(requestError))
    }
  }

  return (
    <div>
      <header className="blog-hero">
        <p className="blog-eyebrow">Wiedza · Inspiracje · Historie</p>
        <h1>Wszystko, co warto przeczytać</h1>
        <p>Świeże wpisy o życiu, designie, podróżach i codziennych rytuałach.</p>
      </header>

      <section className="posts-section" aria-label="Wpisy na blogu">
        <div className="posts-toolbar">
          <h2>Najświeższe wpisy</h2>
          <div className="posts-toolbar-actions">
          {isLoggedIn && <Link className="nav-button nav-button-primary" to="/nowy-wpis">Dodaj wpis</Link>}
          <label className="sort-control">
            <span>Sortuj:</span>
            <select value={sort} onChange={(event) => setSort(event.target.value as Sort)}>
              <option value="date">Według daty</option>
              <option value="best">Najlepsze</option>
              <option value="author">Według autora</option>
              <option value="category">Według kategorii</option>
              <option value="tag">Według tagów</option>
            </select>
          </label>
          <label className="sort-control">
            <span>Kategoria:</span>
            <select value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)}>
              <option value="">Wszystkie</option>
              {categories.map((category) => <option key={category} value={category}>{category}</option>)}
            </select>
          </label>
          <label className="sort-control">
            <span>Tag:</span>
            <select value={tagFilter} onChange={(event) => setTagFilter(event.target.value)}>
              <option value="">Wszystkie</option>
              {tags.map((tag) => <option key={tag} value={tag}>{tag}</option>)}
            </select>
          </label>
          <label className="sort-control">
            <span>Okres:</span>
            <select value={period} onChange={(event) => setPeriod(event.target.value as Period)}>
              <option value="all">Cały czas</option>
              <option value="12">Ostatnie 12 godzin</option>
              <option value="24">Ostatnie 24 godziny</option>
              <option value="48">Ostatnie 48 godzin</option>
              <option value="168">Ostatnie 7 dni</option>
              <option value="custom">Wybrany zakres…</option>
            </select>
          </label>
          {period === 'custom' && (
            <div className="date-range">
              <input type="date" aria-label="Od dnia" value={dateFrom} max={dateTo || undefined}
                onChange={(event) => setDateFrom(event.target.value)} />
              <span>–</span>
              <input type="date" aria-label="Do dnia" value={dateTo} min={dateFrom || undefined}
                onChange={(event) => setDateTo(event.target.value)} />
            </div>
          )}
          </div>
        </div>

        {loading && <p className="posts-state">Ładowanie wpisów…</p>}
        {error && <p className="posts-state posts-error" role="alert">{error}</p>}

        {!loading && !error && posts.length === 0 && <p className="posts-state">Brak wpisów w wybranym okresie.</p>}
        {!loading && !error && (
          <div className="posts-grid">
            {posts.map((post) => (
              <article className="post-card" key={post.id}>
                {/* Cały wiersz prowadzi do wpisu; dostępny z klawiatury jest link w tytule */}
                <div className="post-row post-row-clickable" onClick={() => navigate(`/wpis/${post.id}`)}>
                  <VoteBox score={post.score} myVote={post.myVote} onVote={(value) => vote(post, value)} />
                  {post.imageUrl && (
                    <div className="post-image-wrap">
                      <img className="post-image" src={post.imageUrl} alt="" />
                    </div>
                  )}
                  <div className="post-content">
                    <h3>
                      <Link className="post-title-link" to={`/wpis/${post.id}`} onClick={(event) => event.stopPropagation()}>
                        {post.title}
                      </Link>
                    </h3>
                    {post.excerpt && <p className="post-excerpt">{post.excerpt}</p>}
                    <div className="post-taxonomy">
                      <span className="category-badge">{post.category}</span>
                      {post.tags.map((tag) => <span className="tag-badge" key={tag}>#{tag}</span>)}
                    </div>
                    <p className="post-meta">
                      {post.authorId != null ? (
                        <Link className="post-author post-author-link" to={`/uzytkownik/${post.authorId}`}
                          onClick={(event) => event.stopPropagation()}>{post.author}</Link>
                      ) : (
                        <span className="post-author">{post.author}</span>
                      )}
                      <time dateTime={post.createdAt}>opublikowano: {new Date(post.createdAt).toLocaleDateString('pl-PL')}</time>
                    </p>
                    <span className="post-more">Czytaj całość →</span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {quotes.length > 0 && (
        <section className="quotes-section" aria-label="Cytaty czytelników">
          <div className="posts-toolbar">
            <h2>Cytaty czytelników</h2>
          </div>
          <QuoteList quotes={quotes} />
        </section>
      )}
    </div>
  )
}
