import { useState, type CSSProperties } from 'react'
import { hashText, starPath } from '../fun/art'
import { useStudy } from '../study/context'
import { formatMinutes, studyStreak } from '../study/progress'
import { sourceOf } from '../study/subjects'
import CometGame from './CometGame'
import Modal from './Modal'
import Pip from './Pip'
import './Celebration.css'

const BURST = Array.from({ length: 22 }, (_, i) => {
  const hash = hashText(`burst-${i}`)
  return {
    left: `${4 + (hash % 92)}%`,
    delay: `${((hash >>> 8) % 40) / 100}s`,
    drift: `${((hash >>> 14) % 120) - 60}px`,
    fall: `${200 + ((hash >>> 20) % 180)}px`,
  }
})

// Marks the end of a saved session: says exactly how much was added and to
// which hours, and offers the minigame as a small reward.
function Celebration() {
  const { lastFinished, sessions } = useStudy()
  const [closedId, setClosedId] = useState<string | null>(null)
  const [playing, setPlaying] = useState(false)

  if (!lastFinished || lastFinished.id === closedId) return null
  const close = () => setClosedId(lastFinished.id)

  if (playing) {
    return (
      <CometGame
        onClose={() => {
          setPlaying(false)
          close()
        }}
      />
    )
  }

  const streak = studyStreak(sessions, new Date(lastFinished.startedAt))
  const isRoadmap = sourceOf(lastFinished) === 'roadmap'
  return (
    <Modal labelledBy="celebration-title" className="celebration" onClose={close}>
      <div className="celebration-burst" aria-hidden="true">
        {BURST.map((piece, i) => (
          <svg
            key={i}
            viewBox="0 0 20 20"
            style={{ left: piece.left, animationDelay: piece.delay, '--drift': piece.drift, '--fall': piece.fall } as CSSProperties}
          >
            <path d={starPath(10, 10, 9)} />
          </svg>
        ))}
      </div>
      <Pip mood="cheer" size={112} />
      <h2 id="celebration-title">Session complete</h2>
      <p className="celebration-time">+{formatMinutes(lastFinished.minutes)}</p>
      <p>
        Added to <strong>{isRoadmap ? 'Roadmap hours' : 'Off the Map'}</strong>
        {' · '}
        {lastFinished.stepTitle || lastFinished.subject}
      </p>
      {streak > 1 && <p className="celebration-streak">{streak}-day streak</p>}
      <div className="celebration-actions">
        <button type="button" className="modal-button primary" onClick={close}>
          Done
        </button>
        <button type="button" className="modal-button" onClick={() => setPlaying(true)}>
          Play Comet Catch
        </button>
      </div>
    </Modal>
  )
}

export default Celebration
