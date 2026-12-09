import { useEffect, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router'
import { api, errorMessage } from '../api'
import type { Profile, PublicProfile } from '../api'
import { Avatar } from '../components/Avatar'
import { QuoteList } from '../components/QuoteList'

// Publiczny profil autora; własny profil jest pod /profil
export function UserPage({ currentUser }: { currentUser: Profile | null }) {
  const { id } = useParams()
  const [profile, setProfile] = useState<PublicProfile | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    setProfile(null)
    setError('')
    api<PublicProfile>(`/users/${id}`)
      .then((data) => { if (active) setProfile(data) })
      .catch((requestError) => { if (active) setError(errorMessage(requestError)) })
    return () => { active = false }
  }, [id])

  if (currentUser && String(currentUser.id) === id) return <Navigate to="/profil" replace />

  return (
    <div className="account-page">
      <Link className="text-button back-link" to="/">← Wróć do wpisów</Link>
      {error && <p className="posts-state posts-error" role="alert">{error}</p>}
      {!error && !profile && <p className="posts-state">Ładowanie…</p>}
      {profile && (
        <>
          <section className="panel profile-header">
            <Avatar src={profile.avatar} name={profile.name} size={96} />
            <div className="profile-info">
              <h1>{profile.name}</h1>
              <p>
                Na blogu od {new Date(profile.createdAt).toLocaleDateString('pl-PL')}
                {' '}· Wpisy: {profile.posts.length} · Cytaty: {profile.quotes.length}
              </p>
            </div>
          </section>

          <section>
            <h2>Wpisy</h2>
            {profile.posts.length === 0 && <p className="posts-state">Brak wpisów.</p>}
            <ul className="user-posts">
              {profile.posts.map((post) => (
                <li key={post.id}>
                  <Link className="user-post-title" to={`/wpis/${post.id}`}>{post.title}</Link>
                  {post.excerpt && <span className="user-post-excerpt">{post.excerpt}</span>}
                  <time dateTime={post.createdAt}>{new Date(post.createdAt).toLocaleDateString('pl-PL')}</time>
                </li>
              ))}
            </ul>
          </section>

          <section>
            <h2>Cytaty</h2>
            {profile.quotes.length === 0 && <p className="posts-state">Brak cytatów.</p>}
            <QuoteList quotes={profile.quotes} />
          </section>
        </>
      )}
    </div>
  )
}
