import type { ReactNode } from 'react'

// Treść wpisu to zwykły tekst; osobna linia ![](adres) to obrazek/GIF, a @[film](adres) to film.
const IMAGE_LINE = /^!\[([^\]]*)\]\(([^)\s]+)\)$/
const VIDEO_LINE = /^@\[film\]\(([^)\s]+)\)$/
const safeUrl = (url: string) => /^(\/api\/uploads\/|https?:\/\/)/i.test(url)

export function PostContent({ text }: { text: string }) {
  const blocks: ReactNode[] = []
  let paragraph: string[] = []

  function flush() {
    if (paragraph.length) blocks.push(<p key={blocks.length}>{paragraph.join('\n')}</p>)
    paragraph = []
  }

  for (const line of text.split('\n')) {
    const trimmed = line.trim()
    const image = IMAGE_LINE.exec(trimmed)
    const video = VIDEO_LINE.exec(trimmed)
    if (image && safeUrl(image[2])) {
      flush()
      blocks.push(<img key={blocks.length} className="post-media" src={image[2]} alt={image[1]} loading="lazy" />)
    } else if (video && safeUrl(video[1])) {
      flush()
      blocks.push(<video key={blocks.length} className="post-media" src={video[1]} controls preload="metadata" />)
    } else {
      paragraph.push(line)
    }
  }
  flush()

  return <div className="post-full">{blocks}</div>
}
