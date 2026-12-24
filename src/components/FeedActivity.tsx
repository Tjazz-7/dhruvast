import { useState, type FormEvent } from 'react'
import { hashText } from '../fun/art'
import { normalizeAnswer } from '../feed/activities'
import type { FeedActivity as Activity } from '../feed/videos'

// The interactive part of an activity card. Tap and type only: dragging would
// fight the feed's own scrolling on a phone.
function FeedActivity({ id, activity, onDone }: { id: string; activity: Activity; onDone: () => void }) {
  return activity.type === 'match' ? (
    <MatchPairs id={id} pairs={activity.pairs} onDone={onDone} />
  ) : (
    <TypeAnswer answers={activity.answers} explanation={activity.explanation} onDone={onDone} />
  )
}

function MatchPairs({ id, pairs, onDone }: { id: string; pairs: [string, string][]; onDone: () => void }) {
  // The right column is shuffled the same way every time, so it never lines up with the left.
  const [rights] = useState(() =>
    pairs
      .map(([, right]) => right)
      .sort((a, b) => hashText(`${id}:${a}`) - hashText(`${id}:${b}`) || a.localeCompare(b)),
  )
  const [picked, setPicked] = useState<string | null>(null)
  const [matched, setMatched] = useState<string[]>([])
  const [message, setMessage] = useState('')
  const rightOf = new Map(pairs)
  const allDone = matched.length === pairs.length

  const pickRight = (right: string) => {
    if (!picked) {
      setMessage('Pick something on the left first.')
      return
    }
    if (rightOf.get(picked) === right) {
      const next = [...matched, picked]
      setMatched(next)
      setPicked(null)
      setMessage(next.length === pairs.length ? 'All matched!' : 'That’s a pair.')
      if (next.length === pairs.length) onDone()
    } else {
      setMessage('Not a pair — try another.')
    }
  }

  return (
    <div className="activity-match">
      <div className="activity-column" role="group" aria-label="Left side">
        {pairs.map(([left]) => (
          <button
            key={left}
            type="button"
            className="activity-choice"
            aria-pressed={picked === left}
            disabled={matched.includes(left)}
            onClick={() => {
              setPicked(left)
              setMessage('')
            }}
          >
            {matched.includes(left) && <span aria-hidden="true">✓ </span>}
            {left}
          </button>
        ))}
      </div>
      <div className="activity-column" role="group" aria-label="Right side">
        {rights.map((right) => {
          const done = matched.some((left) => rightOf.get(left) === right)
          return (
            <button key={right} type="button" className="activity-choice" disabled={done || allDone} onClick={() => pickRight(right)}>
              {done && <span aria-hidden="true">✓ </span>}
              {right}
            </button>
          )
        })}
      </div>
      <p className={`activity-message${allDone ? ' done' : ''}`} aria-live="polite">
        {message}
      </p>
    </div>
  )
}

function TypeAnswer({ answers, explanation, onDone }: { answers: string[]; explanation: string; onDone: () => void }) {
  const [guess, setGuess] = useState('')
  const [tries, setTries] = useState(0)
  const [result, setResult] = useState<'right' | 'wrong' | 'shown' | null>(null)
  const finished = result === 'right' || result === 'shown'

  const check = (event: FormEvent) => {
    event.preventDefault()
    if (!guess.trim()) return
    const right = answers.some((answer) => normalizeAnswer(answer) === normalizeAnswer(guess))
    setTries((count) => count + 1)
    setResult(right ? 'right' : 'wrong')
    if (right) onDone()
  }

  return (
    <form className="activity-type" onSubmit={check} noValidate>
      <div className="activity-type-row">
        <input
          aria-label="Your answer"
          inputMode="numeric"
          value={guess}
          disabled={finished}
          onChange={(event) => {
            setGuess(event.target.value)
            if (result === 'wrong') setResult(null)
          }}
        />
        <button type="submit" className="activity-check" disabled={finished}>
          Check
        </button>
      </div>
      <p className={`activity-message${finished ? ' done' : ''}`} aria-live="polite">
        {result === 'right' && `Correct! ${explanation}`}
        {result === 'shown' && `The answer: ${explanation}`}
        {result === 'wrong' && 'Not quite — try again.'}
      </p>
      {result === 'wrong' && tries >= 2 && (
        <button
          type="button"
          className="activity-reveal"
          onClick={() => {
            setResult('shown')
            onDone()
          }}
        >
          Show the answer
        </button>
      )}
    </form>
  )
}

export default FeedActivity
