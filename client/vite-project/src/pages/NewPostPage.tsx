import { useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { useEffect, useRef } from 'react'
import type { Post } from '../api'
import { api, errorMessage, uploadFile } from '../api'
import { PostContent } from '../components/PostContent'
import { resizeImageToFit } from '../resizeImage'

const MAX_WORDS = 2000
const countWords = (text: string) => text.split(/\s+/).filter(Boolean).length
const CATEGORIES = ['Życie', 'Podróże', 'Design', 'Kuchnia', 'Technologia', 'Inne']

export function NewPostPage() {
  const [title, setTitle] = useState('')
  const [excerpt, setExcerpt] = useState('')
  const [content, setContent] = useState('')
  const [imageUrl, setImageUrl] = useState('')
  const [category, setCategory] = useState('')
  const [tagsInput, setTagsInput] = useState('')
  const [fileName, setFileName] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const contentRef = useRef<HTMLTextAreaElement>(null)
  const navigate = useNavigate()
  const { id } = useParams() // z adresem /wpis/:id/edytuj formularz edytuje istniejący wpis
  const editing = id !== undefined
  const [loaded, setLoaded] = useState(!editing)

  useEffect(() => {
    if (!editing) return
    let active = true
    api<Post>(`/posts/${id}`)
      .then((post) => {
        if (!active) return
        if (!post.canEdit) { setError('Tego wpisu nie można już edytować.'); return }
        setTitle(post.title)
        setExcerpt(post.excerpt)
        setContent(post.content)
        setImageUrl(post.imageUrl)
        setCategory(post.category)
        setTagsInput(post.tags.join(', '))
        if (post.imageUrl.startsWith('data:')) setFileName('zapisana miniaturka')
        setLoaded(true)
      })
      .catch((requestError) => { if (active) setError(errorMessage(requestError)) })
    return () => { active = false }
  }, [editing, id])

  const words = countWords(content)
  const tooLong = words > MAX_WORDS
  const isUploaded = imageUrl.startsWith('data:')

  async function chooseFile(event: ChangeEvent<HTMLInputElement>) {
    const input = event.target
    const file = input.files?.[0]
    if (!file) return
    setError('')
    try {
      setImageUrl(await resizeImageToFit(file))
      setFileName(file.name)
    } catch {
      setError('Nie udało się odczytać miniaturki. Wybierz plik JPG, PNG lub WebP.')
    }
    input.value = ''
  }

  // Wysyła plik na serwer i wstawia go w treść w miejscu kursora
  async function insertMedia(event: ChangeEvent<HTMLInputElement>) {
    const input = event.target
    const file = input.files?.[0]
    if (!file) return
    setError('')
    setUploading(true)
    try {
      const url = await uploadFile(file)
      const marker = file.type.startsWith('video/') ? `@[film](${url})` : `![](${url})`
      const area = contentRef.current
      const at = area?.selectionStart ?? content.length
      const end = area?.selectionEnd ?? at
      const before = content.slice(0, at)
      const lead = before && !before.endsWith('\n') ? '\n' : ''
      setContent(`${before}${lead}${marker}\n${content.slice(end)}`)
    } catch (uploadError) {
      setError(errorMessage(uploadError))
    }
    setUploading(false)
    input.value = ''
  }

  function clearImage() {
    setImageUrl('')
    setFileName('')
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    if (tooLong) { setError(`Treść może mieć maksymalnie ${MAX_WORDS} słów`); return }
    const tags = [...new Set(tagsInput.split(',').map((tag) => tag.trim()).filter(Boolean))]
    if (!category) { setError('Wybierz kategorię.'); return }
    if (tags.length === 0) { setError('Podaj co najmniej jeden tag.'); return }
    setSaving(true)
    try {
      if (editing) {
        await api(`/posts/${id}`, 'PUT', { title, excerpt, content, imageUrl, category, tags })
        navigate(`/wpis/${id}`)
      } else {
        await api('/posts', 'POST', { title, excerpt, content, imageUrl, category, tags })
        navigate('/')
      }
    } catch (requestError) {
      setError(errorMessage(requestError))
      setSaving(false)
    }
  }

  return (
    <div className="new-post-page">
      <Link className="text-button back-link" to={editing ? `/wpis/${id}` : '/'}>{editing ? '← Wróć do wpisu' : '← Wróć do wpisów'}</Link>
      <h1>{editing ? 'Edycja wpisu' : 'Nowy wpis'}</h1>
      {!loaded && !error && <p className="posts-state">Ładowanie…</p>}

      {loaded && <section className="panel">
        <form className="register-form" onSubmit={submit}>
          <label htmlFor="post-title">Tytuł (3–160 znaków)</label>
          <input id="post-title" required minLength={3} maxLength={160}
            value={title} onChange={(event) => setTitle(event.target.value)} />

          <label htmlFor="post-excerpt">Opis (opcjonalnie, do 200 znaków)</label>
          <textarea id="post-excerpt" maxLength={200} rows={3}
            value={excerpt} onChange={(event) => setExcerpt(event.target.value)} />
          <span className="char-count">{excerpt.length}/200</span>

          <label htmlFor="post-category">Kategoria (wymagane)</label>
          <select id="post-category" required value={category} onChange={(event) => setCategory(event.target.value)}>
            <option value="">Wybierz kategorię</option>
            {CATEGORIES.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>

          <label htmlFor="post-tags">Tagi (wymagane, oddziel przecinkami)</label>
          <input id="post-tags" required value={tagsInput}
            placeholder="np. ogród, inspiracje"
            onChange={(event) => setTagsInput(event.target.value)} />

          <label htmlFor="post-content">Treść (do {MAX_WORDS} słów)</label>
          <textarea id="post-content" ref={contentRef} required rows={14}
            value={content} onChange={(event) => setContent(event.target.value)} />
          <div className="content-tools">
            <label className="nav-button nav-button-light file-button">
              {uploading ? 'Wysyłanie…' : 'Dodaj obrazek / GIF / film'}
              <input className="visually-hidden" type="file" disabled={uploading}
                accept="image/png,image/jpeg,image/webp,image/gif,video/mp4,video/webm" onChange={insertMedia} />
            </label>
            <span className="char-count">Plik pojawi się w treści w miejscu kursora</span>
          </div>
          <span className={`char-count${tooLong ? ' char-count-over' : ''}`}>{words}/{MAX_WORDS} słów</span>

          {content.trim() && (
            <div className="content-preview" aria-label="Podgląd treści">
              <span className="content-preview-label">Podgląd treści</span>
              <PostContent text={content} />
            </div>
          )}

          <label htmlFor="post-image">Miniaturka (opcjonalnie)</label>
          <div className="image-picker">
            <label className="nav-button nav-button-light file-button">
              Wybierz z komputera
              <input className="visually-hidden" type="file" accept="image/png,image/jpeg,image/webp" onChange={chooseFile} />
            </label>
            {imageUrl && <button className="text-button" type="button" onClick={clearImage}>Usuń obrazek</button>}
          </div>
          {isUploaded ? (
            <>
              <span className="char-count">Wybrano plik: {fileName}</span>
              <img className="image-preview" src={imageUrl} alt="Podgląd miniaturki" />
            </>
          ) : (
            <>
              <input id="post-image" type="url" maxLength={1000} placeholder="…albo wklej adres https://…"
                value={imageUrl} onChange={(event) => setImageUrl(event.target.value)} />
              {imageUrl && <img className="image-preview" src={imageUrl} alt="Podgląd miniaturki" />}
            </>
          )}

          {error && <div className="form-message form-error" role="alert">{error}</div>}
          <button className="register-button" type="submit" disabled={saving}>
            {saving ? 'Zapisywanie…' : editing ? 'Zapisz zmiany' : 'Opublikuj'}
          </button>
        </form>
      </section>}
    </div>
  )
}
