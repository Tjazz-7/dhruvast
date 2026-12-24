import { newId } from '../roadmap/model'
import { parseDateKey, toDateKey } from './dates'

export type StudySession = {
  id: string
  subject: string
  startedAt: string // ISO timestamp
  minutes: number
  stepId?: string
  stepTitle?: string
  manual?: boolean
  // Time outside the roadmap lives in a folder; subject is that folder's name.
  folderId?: string
  note?: string
}

export type ActiveSession = {
  subject: string
  startedAt: number // ms since epoch
  plannedMinutes: number
  stepId?: string
  stepTitle?: string
  folderId?: string
}

export const SESSION_LENGTHS = [25, 45, 60]
export const MAX_SUBJECT_LENGTH = 80
// One sitting longer than this is almost certainly a typo ("600" for "60").
export const MAX_LOGGED_MINUTES = 12 * 60

export function remainingSeconds(active: ActiveSession, now: number): number {
  const end = active.startedAt + active.plannedMinutes * 60_000
  return Math.max(0, Math.ceil((end - now) / 1000))
}

export function elapsedSeconds(active: ActiveSession, now: number): number {
  const seconds = Math.floor((now - active.startedAt) / 1000)
  return Math.min(active.plannedMinutes * 60, Math.max(0, seconds))
}

export function elapsedMinutes(active: ActiveSession, now: number): number {
  const minutes = Math.floor((now - active.startedAt) / 60_000)
  return Math.min(active.plannedMinutes, Math.max(0, minutes))
}

// Under a minute isn't counted, so an accidental start-then-stop doesn't
// clutter the history. The stop button says so while it applies.
export function tooShortToSave(active: ActiveSession, now: number): boolean {
  return elapsedMinutes(active, now) < 1
}

export function stopLabel(active: ActiveSession, now: number): string {
  return tooShortToSave(active, now) ? 'Cancel (under a minute)' : 'Stop and save'
}

// A finished (or stopped) session becomes a log entry, unless it was too short.
export function finishSession(active: ActiveSession, now: number): StudySession | null {
  if (tooShortToSave(active, now)) return null
  const minutes = elapsedMinutes(active, now)
  return {
    id: newId(),
    subject: active.subject,
    startedAt: new Date(active.startedAt).toISOString(),
    minutes,
    ...(active.stepId ? { stepId: active.stepId, stepTitle: active.stepTitle } : {}),
    ...(active.folderId ? { folderId: active.folderId } : {}),
  }
}

export function formatClock(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}

export function validateSubject(raw: string): string | null {
  const subject = raw.trim()
  if (!subject) return 'Choose or type a topic.'
  if (subject.length > MAX_SUBJECT_LENGTH) return `Keep the topic under ${MAX_SUBJECT_LENGTH} characters.`
  return null
}

export type ManualLogInput = { subject: string; minutes: string; date: string; note?: string }

// Time studied away from the app (a library session, a lecture). Everything
// arrives as text from form fields, so each part is checked before it counts.
export function validateManualLog(
  input: ManualLogInput,
  now: Date,
): { session: StudySession } | { error: string } {
  const subjectError = validateSubject(input.subject)
  if (subjectError) return { error: subjectError }

  const minutesText = input.minutes.trim()
  if (!/^\d+$/.test(minutesText)) return { error: 'Enter the minutes as a whole number, like 45.' }
  const minutes = Number(minutesText)
  if (minutes < 1) return { error: 'Log at least 1 minute.' }
  if (minutes > MAX_LOGGED_MINUTES) {
    return { error: `That’s over ${MAX_LOGGED_MINUTES / 60} hours in one sitting — split it into separate sessions.` }
  }

  const day = parseDateKey(input.date)
  if (!day) return { error: 'Pick a valid date.' }
  if (input.date > toDateKey(now)) return { error: 'You can’t log time for a day that hasn’t happened yet.' }

  const note = input.note?.trim()
  if (note && note.length > MAX_SUBJECT_LENGTH) return { error: `Keep the note under ${MAX_SUBJECT_LENGTH} characters.` }

  day.setHours(12)
  return {
    session: {
      id: newId(),
      subject: input.subject.trim(),
      startedAt: day.toISOString(),
      minutes,
      manual: true,
      ...(note ? { note } : {}),
    },
  }
}

// Storage. Saved data can be edited by hand or left over from an older
// version, so anything malformed is dropped rather than crashing the app.

const SESSIONS_KEY = 'pathfinder-sessions'
const ACTIVE_KEY = 'pathfinder-active-session'

function isSession(value: unknown): value is StudySession {
  const s = value as StudySession
  return (
    typeof s === 'object' &&
    s !== null &&
    typeof s.id === 'string' &&
    typeof s.subject === 'string' &&
    typeof s.startedAt === 'string' &&
    !Number.isNaN(Date.parse(s.startedAt)) &&
    typeof s.minutes === 'number' &&
    s.minutes > 0 &&
    s.minutes <= MAX_LOGGED_MINUTES
  )
}

function isActiveSession(value: unknown): value is ActiveSession {
  const a = value as ActiveSession
  return (
    typeof a === 'object' &&
    a !== null &&
    typeof a.subject === 'string' &&
    typeof a.startedAt === 'number' &&
    Number.isFinite(a.startedAt) &&
    typeof a.plannedMinutes === 'number' &&
    a.plannedMinutes > 0 &&
    a.plannedMinutes <= MAX_LOGGED_MINUTES
  )
}

export function readJson(key: string): unknown {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export function writeJson(key: string, value: unknown) {
  try {
    if (value === null) localStorage.removeItem(key)
    else localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Storage unavailable: everything still works for this visit.
  }
}

export function loadSessions(): StudySession[] {
  const data = readJson(SESSIONS_KEY)
  return Array.isArray(data) ? data.filter(isSession) : []
}

export function saveSessions(sessions: StudySession[]) {
  writeJson(SESSIONS_KEY, sessions)
}

export function loadActiveSession(): ActiveSession | null {
  const data = readJson(ACTIVE_KEY)
  return isActiveSession(data) ? data : null
}

export function saveActiveSession(active: ActiveSession | null) {
  writeJson(ACTIVE_KEY, active)
}
