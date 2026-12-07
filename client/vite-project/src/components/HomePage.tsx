import { useEffect, useState } from 'react'
import { api } from '../api'
import type { Quote } from '../api'
import { QuoteList } from './QuoteList'

type Post = {
  id: number
  title: string
  excerpt: string
  imageUrl: string
  author: string
  createdAt: string
}

export function HomePage() {
  const [posts, setPosts] = useState<Post[]>([])
  const [sort, setSort] = useState<'date' | 'author'>('date')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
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
