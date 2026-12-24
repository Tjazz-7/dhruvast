import { addDays, toDateKey } from './dates'
import type { StudySession } from './sessions'

export function formatMinutes(total: number): string {
  const minutes = Math.max(0, Math.round(total))
  if (minutes < 60) return `${minutes}m`
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  return rest === 0 ? `${hours}h` : `${hours}h ${String(rest).padStart(2, '0')}m`
}

function sessionDay(session: StudySession): string {
  return toDateKey(new Date(session.startedAt))
}

// Sessions from the last `days` calendar days, today included.
export function sessionsInLastDays(sessions: StudySession[], days: number, now: Date): StudySession[] {
  const firstDay = toDateKey(addDays(now, -(days - 1)))
  return sessions.filter((s) => sessionDay(s) >= firstDay)
}

export function totalMinutes(sessions: StudySession[]): number {
  return sessions.reduce((sum, s) => sum + s.minutes, 0)
}

export function minutesByStep(sessions: StudySession[]): Map<string, number> {
  const totals = new Map<string, number>()
  for (const session of sessions) {
    if (session.stepId) totals.set(session.stepId, (totals.get(session.stepId) ?? 0) + session.minutes)
  }
  return totals
}

// Consecutive days with at least one session, ending today — or yesterday, so
// a streak isn't shown as broken before the student has had a chance to study
// today.
export function studyStreak(sessions: StudySession[], now: Date): number {
  const studiedDays = new Set(sessions.map(sessionDay))
  let day = studiedDays.has(toDateKey(now)) ? now : addDays(now, -1)
  let streak = 0
  while (studiedDays.has(toDateKey(day))) {
    streak++
    day = addDays(day, -1)
  }
  return streak
}
