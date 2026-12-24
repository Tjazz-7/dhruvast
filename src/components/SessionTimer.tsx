import { useEffect, useState } from 'react'
import { prefersReducedMotion } from '../intro'
import { useStudy } from '../study/context'
import { formatMinutes } from '../study/progress'
import { elapsedSeconds, formatClock, remainingSeconds, stopLabel, type ActiveSession } from '../study/sessions'
import Pip from './Pip'
import './SessionTimer.css'

const TICKS = Array.from({ length: 12 }, (_, i) => i * 30)

// The time now, refreshed every animation frame (about 60 times a second)
// so the second hand sweeps smoothly; once a second when the student asks
// their system for less motion, or where frames aren't available.
function useFrameTime(secondTick: number): number {
  const [smooth] = useState(() => !prefersReducedMotion())
  const [frameTime, setFrameTime] = useState(secondTick)
  useEffect(() => {
    if (!smooth || typeof requestAnimationFrame !== 'function') return
    let frame = requestAnimationFrame(function tick() {
      setFrameTime(Date.now())
      frame = requestAnimationFrame(tick)
    })
    return () => cancelAnimationFrame(frame)
  }, [smooth])
  return Math.max(frameTime, secondTick)
}

// An analog clock for the session: the second hand sweeps once a minute, and
// the minutes studied sit above it as a number. Where there's no room for a
// readable clock (a phone, a short window), the stylesheet shows the same
// time as a digital count instead.
function StudyClock({ active, now }: { active: ActiveSession; now: number }) {
  const seconds = elapsedSeconds(active, now)
  const minutes = Math.floor(seconds / 60)
  const second = seconds % 60
  const sweepMs = Math.min(active.plannedMinutes * 60_000, Math.max(0, useFrameTime(now) - active.startedAt))
  const handAngle = Number((((sweepMs / 1000) % 60) * 6).toFixed(2))
  return (
    <div className="study-clock">
      {/* Seconds for the first minute, so a new session visibly counts up. */}
      <span className="study-clock-minutes">{minutes > 0 ? `${minutes} min` : `${second} sec`}</span>
      <svg
        className="study-clock-face"
        viewBox="0 0 100 100"
        role="img"
        aria-label={`${minutes} minutes ${second} seconds studied`}
      >
        <circle className="study-clock-rim" cx="50" cy="50" r="46" />
        {TICKS.map((angle) => (
          <line key={angle} className="study-clock-tick" x1="50" y1="8" x2="50" y2="15" transform={`rotate(${angle} 50 50)`} />
        ))}
        <line className="study-clock-second" x1="50" y1="56" x2="50" y2="12" transform={`rotate(${handAngle} 50 50)`} />
        <circle className="study-clock-pin" cx="50" cy="50" r="3.5" />
      </svg>
      <span className="study-clock-digital">{formatClock(seconds)}</span>
      <span className="study-clock-pip">
        <Pip mood="focus" size={40} />
      </span>
    </div>
  )
}

// Lives in the sidebar, so a running session is visible from every page.
function SessionTimer() {
  const { active, now, stop, lastFinished, lastDiscarded, dismissFinished, openStartDialog } = useStudy()

  if (active) {
    const remaining = remainingSeconds(active, now)
    const fraction = 1 - remaining / (active.plannedMinutes * 60)
    return (
      <div className="session-timer running" role="timer" aria-live="off">
        <span className="session-timer-label">Studying</span>
        <strong className="session-timer-subject">{active.subject}</strong>
        {active.stepTitle && <span className="session-timer-step">{active.stepTitle}</span>}
        <StudyClock active={active} now={now} />
        <span className="session-timer-bar" aria-hidden="true">
          <span style={{ width: `${Math.min(100, fraction * 100)}%` }} />
        </span>
        <button type="button" className="session-timer-stop" onClick={stop}>
          {stopLabel(active, now)}
        </button>
      </div>
    )
  }

  if (lastFinished) {
    return (
      <div className="session-timer done" role="status">
        <span className="session-timer-label">Session saved</span>
        <strong className="session-timer-subject">
          {formatMinutes(lastFinished.minutes)} of {lastFinished.subject}
        </strong>
        <button type="button" className="session-timer-link" onClick={dismissFinished}>
          Dismiss
        </button>
      </div>
    )
  }

  if (lastDiscarded) {
    return (
      <div className="session-timer done" role="status">
        <span className="session-timer-label">Not saved</span>
        <span>Sessions under a minute aren’t logged.</span>
        <button type="button" className="session-timer-link" onClick={dismissFinished}>
          Dismiss
        </button>
      </div>
    )
  }

  return (
    <button type="button" className="session-timer idle" onClick={() => openStartDialog()}>
      <span className="session-timer-label">No session running</span>
      <span>Start studying →</span>
    </button>
  )
}

export default SessionTimer
