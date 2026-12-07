import type { Quote } from '../api'
import { Avatar } from './Avatar'

type QuoteListProps = {
  quotes: Quote[]
  onDelete?: (quote: Quote) => void
}

export function QuoteList({ quotes, onDelete }: QuoteListProps) {
  return (
    <ul className="quote-list">
      {quotes.map((quote) => (
        <li className="quote-card" key={quote.id}>
          <blockquote>{quote.content}</blockquote>
          <footer>
            <Avatar src={quote.author.avatar} name={quote.author.name} size={32} />
            <span className="quote-meta">
              <strong>{quote.author.name}</strong>
              <time dateTime={quote.createdAt}>{new Date(quote.createdAt).toLocaleDateString('pl-PL')}</time>
            </span>
            {onDelete && (
              <button className="text-button quote-delete" type="button" onClick={() => onDelete(quote)}>Usuń</button>
            )}
          </footer>
        </li>
      ))}
    </ul>
  )
}
