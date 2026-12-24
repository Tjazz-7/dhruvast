import { formatDateKey, toDateKey } from '../study/dates'
import { formatMinutes } from '../study/progress'
import type { StudySession } from '../study/sessions'
import { sourceOf, type StudySource } from '../study/subjects'
import { hashText } from './art'

export const SKY_WIDTH = 600
export const SKY_HEIGHT = 100
const MAX_STARS = 60
const SIDE_MARGIN = 30

export type SkyStar = {
  id: string
  x: number
  y: number
  radius: number
  delay: number
  source: StudySource
  label: string
}

// What a session was, in one line: "The call stack · 25m · Mon, Nov 9".
export function describeSession(session: StudySession): string {
  const name = session.stepTitle || session.note || session.subject
  return `${name} · ${formatMinutes(session.minutes)} · ${formatDateKey(toDateKey(new Date(session.startedAt)))}`
}

// One star per session, oldest on the left, so the line joining them grows like
// a constellation. A star's height comes from the session's id, so it stays put,
// and longer sessions make bigger stars. Sessions arrive newest first.
export function skyStars(sessions: StudySession[]): SkyStar[] {
  const shown = sessions.slice(0, MAX_STARS).reverse()
  const spacing = shown.length > 1 ? (SKY_WIDTH - 2 * SIDE_MARGIN) / (shown.length - 1) : 0
  return shown.map((session, index) => {
    const hash = hashText(session.id)
    return {
      id: session.id,
      x: shown.length > 1 ? Math.round(SIDE_MARGIN + index * spacing) : SKY_WIDTH / 2,
      y: 18 + (hash % 65),
      radius: 7 + (Math.min(session.minutes, 90) / 90) * 7,
      delay: ((hash >>> 20) % 40) / 10,
      source: sourceOf(session),
      label: describeSession(session),
    }
  })
}
