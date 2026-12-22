import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { api, errorMessage } from '../api'
import type { Post } from '../api'
import type { Profile } from '../api'
import { PostContent } from '../components/PostContent'
import { VoteBox } from '../components/VoteBox'

type PostPageProps = { isLoggedIn: boolean; currentUser: Profile | null; onRequireLogin: () => void }

// Pełny widok jednego wpisu (np. z listy wpisów na profilu autora)
export function PostPage({ isLoggedIn, currentUser, onRequireLogin }: PostPageProps) {
  const { id } = useParams()
  const [post, setPost] = useState<Post | null>(null)
  const [error, setError] = useState('')
  const navigate = useNavigate()

  useEffect(() => {
    let active = true
    setPost(null)
    setError('')
    api<Post>(`/posts/${id}`)
      .then((data) => { if (active) setPost(data) })
      .catch((requestError) => { if (active) setError(errorMessage(requestError)) })
    return () => { active = false }
  }, [id, isLoggedIn])

  async function vote(value: 1 | -1) {
    if (!post) return
    if (!isLoggedIn) { onRequireLogin(); return }
    try {
      const result = await api<{ score: number; myVote: number }>(
        `/posts/${post.id}/vote`, 'POST', { value: post.myVote === value ? 0 : value })
      setPost({ ...post, ...result })
    } catch (requestError) {
      setError(errorMessage(requestError))
    }
  }

  async function remove() {
    if (!post || !window.confirm('Usunąć ten wpis? Tej operacji nie można cofnąć.')) return
    try {
      await api(`/posts/${post.id}`, 'DELETE')
      navigate('/')
    } catch (requestError) {
      setError(errorMessage(requestError))
    }
  }

  return (
    <article className="post-page">
      <Link className="text-button back-link" to="/">← Wróć do wpisów</Link>
      {error && <p className="posts-state posts-error" role="alert">{error}</p>}
      {!error && !post && <p className="posts-state">Ładowanie…</p>}
      {post && (
        <div className="post-page-body">
          <VoteBox score={post.score} myVote={post.myVote} onVote={vote} />
          <div className="post-page-main">
            <h1>{post.title}</h1>
            <p className="post-meta">
              {post.authorId != null
                ? <Link className="post-author post-author-link" to={`/uzytkownik/${post.authorId}`}>{post.author}</Link>
                : <span className="post-author">{post.author}</span>}
              <time dateTime={post.createdAt}>opublikowano: {new Date(post.createdAt).toLocaleDateString('pl-PL')}</time>
            </p>
            <div className="post-taxonomy post-taxonomy-page">
              <span className="category-badge">{post.category}</span>
              {post.tags.map((tag) => <span className="tag-badge" key={tag}>#{tag}</span>)}
            </div>
            {post.canEdit && (
              <div className="post-owner-tools">
                <Link className="nav-button nav-button-light" to={`/wpis/${post.id}/edytuj`}>Edytuj</Link>
                <button className="nav-button nav-button-light" type="button" onClick={remove}>Usuń</button>
                {currentUser?.role !== 'admin' && post.editableUntil && (
                  <span className="char-count">
                    Możesz zmieniać wpis do {new Date(post.editableUntil).toLocaleString('pl-PL', { dateStyle: 'short', timeStyle: 'short' })}
                  </span>
                )}
              </div>
            )}
            {post.imageUrl && <img className="post-media" src={post.imageUrl} alt="" />}
            {post.excerpt && <p className="post-page-lead">{post.excerpt}</p>}
            {post.content ? <PostContent text={post.content} /> : null}
          </div>
        </div>
      )}
    </article>
  )
}
