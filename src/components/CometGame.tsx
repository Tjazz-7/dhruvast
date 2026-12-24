import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { starPath } from '../fun/art'
import {
  FIELD,
  PLAYER_Y,
  POINTS,
  STARTING_LIVES,
  loadBestScore,
  newGame,
  recordScore,
  secondsLeft,
  stepGame,
  type FallingItem,
  type GameState,
} from '../fun/cometGame'
import Modal from './Modal'
import './CometGame.css'

function FallingShape({ item }: { item: FallingItem }) {
  if (item.kind === 'rock') {
    return (
      <path
        className="comet-rock"
        d={`M${item.x - 11} ${item.y + 2}l5 -11l11 -2l6 9l-3 11l-11 3z`}
      />
    )
  }
  if (item.kind === 'comet') {
    return (
      <g>
        <path className="comet-tail" d={`M${item.x - 7} ${item.y}L${item.x} ${item.y - 38}L${item.x + 7} ${item.y}Z`} />
        <path className="comet-comet" d={starPath(item.x, item.y, 14)} />
      </g>
    )
  }
  return <path className="comet-star" d={starPath(item.x, item.y, 11)} />
}

// The hidden minigame: fly along the bottom, catch what shines, dodge the rocks.
function CometGame({ onClose }: { onClose: () => void }) {
  const [game, setGame] = useState<GameState | null>(null)
  const [best, setBest] = useState(loadBestScore)
  const current = useRef<GameState | null>(null)
  const held = useRef({ left: false, right: false })
  const pointerX = useRef<number | null>(null)
  const playing = game !== null && !game.over

  const play = () => {
    current.current = newGame()
    pointerX.current = null
    setGame(current.current)
  }

  useEffect(() => {
    if (!playing) return
    const setKey = (event: KeyboardEvent, down: boolean) => {
      if (event.key === 'ArrowLeft' || event.key === 'a') held.current.left = down
      else if (event.key === 'ArrowRight' || event.key === 'd') held.current.right = down
      else return
      event.preventDefault()
      pointerX.current = null
    }
    // Pressing Play removes the Play button, and the keyboard focus with it, so
    // the dialog's own Escape never heard the key (cold-user test, 2026-11-29).
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
      else setKey(event, true)
    }
    const onKeyUp = (event: KeyboardEvent) => setKey(event, false)
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)

    let last = performance.now()
    let frame = requestAnimationFrame(function tick(time) {
      const direction = held.current.left === held.current.right ? 0 : held.current.left ? -1 : 1
      const next = stepGame(current.current!, (time - last) / 1000, { direction, targetX: pointerX.current })
      last = time
      current.current = next
      setGame(next)
      if (next.over) setBest(recordScore(next.score))
      else frame = requestAnimationFrame(tick)
    })

    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
    }
  }, [playing, onClose])

  const steer = (event: PointerEvent<SVGSVGElement>) => {
    const box = event.currentTarget.getBoundingClientRect()
    if (box.width > 0) pointerX.current = ((event.clientX - box.left) / box.width) * FIELD.width
  }

  const shipX = game?.playerX ?? FIELD.width / 2

  return (
    <Modal labelledBy="comet-title" className="comet-game" onClose={onClose}>
      <div className="comet-top">
        <h2 id="comet-title">Comet Catch</h2>
        <button type="button" className="comet-close" aria-label="Close Comet Catch" onClick={onClose}>
          ×
        </button>
        <p className="comet-hud">
          <span>Score {game?.score ?? 0}</span>
          <span>{game ? secondsLeft(game) : 30}s</span>
          <span aria-label={`${game?.lives ?? STARTING_LIVES} lives`}>{'♥'.repeat(game?.lives ?? STARTING_LIVES)}</span>
        </p>
      </div>

      <svg
        className="comet-field"
        viewBox={`0 0 ${FIELD.width} ${FIELD.height}`}
        role="img"
        aria-label="Comet Catch play area"
        onPointerMove={steer}
        onPointerDown={steer}
      >
        {game?.items.map((item) => <FallingShape key={item.id} item={item} />)}
        <g transform={`translate(${shipX} ${PLAYER_Y})`}>
          <path className="comet-dome" d="M-13 2a13 13 0 0 1 26 0z" />
          <circle className="comet-eye" cx="-5" cy="-3" r="2" />
          <circle className="comet-eye" cx="5" cy="-3" r="2" />
          <ellipse className="comet-ship" cx="0" cy="6" rx="26" ry="8" />
        </g>
      </svg>

      {!playing && (
        <div className="comet-panel">
          {game ? (
            <p role="status">
              Final score <strong>{game.score}</strong>
              {game.score > 0 && game.score === best ? ' — a new best!' : ` · Best ${best}`}
            </p>
          ) : (
            <p>
              Move with the arrow keys or your mouse. Stars are worth {POINTS.star}, comets {POINTS.comet}. Three rocks
              and the run is over.
              {best > 0 && ` Your best is ${best}.`}
            </p>
          )}
          <div className="comet-actions">
            <button type="button" className="modal-button primary" onClick={play}>
              {game ? 'Play again' : 'Play'}
            </button>
            <button type="button" className="modal-button" onClick={onClose}>
              Back to studying
            </button>
          </div>
        </div>
      )}
    </Modal>
  )
}

export default CometGame
