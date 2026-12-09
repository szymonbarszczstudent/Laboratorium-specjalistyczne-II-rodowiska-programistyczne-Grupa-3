type VoteBoxProps = {
  score: number
  myVote: number
  onVote: (value: 1 | -1) => void
}

export function VoteBox({ score, myVote, onVote }: VoteBoxProps) {
  return (
    <div className="vote-box" onClick={(event) => event.stopPropagation()}>
      <button type="button" className={`vote-button${myVote === 1 ? ' vote-up-active' : ''}`}
        aria-label="Daj plusa" aria-pressed={myVote === 1} onClick={() => onVote(1)}>▲</button>
      <span className="vote-score" aria-label={`Ocena: ${score}`}>{score}</span>
      <button type="button" className={`vote-button${myVote === -1 ? ' vote-down-active' : ''}`}
        aria-label="Daj minusa" aria-pressed={myVote === -1} onClick={() => onVote(-1)}>▼</button>
    </div>
  )
}
