import { findUniversity, universityFromName } from '../library/universities'
import { addDays, toDateKey } from '../study/dates'
import { studyStreak, totalMinutes } from '../study/progress'
import { readJson, writeJson, type StudySession } from '../study/sessions'

// The student's own profile: who they are, kept on this device only.
export type Profile = {
  name: string
  university: string
  // Set when the university is one Dhruvast knows the courses of.
  universityId?: string
}

const PROFILE_KEY = 'pathfinder-profile'
export const MAX_PROFILE_FIELD = 60
export const EMPTY_PROFILE: Profile = { name: '', university: '' }

function cleanField(value: unknown): string {
  return typeof value === 'string' ? value.trim().slice(0, MAX_PROFILE_FIELD) : ''
}

// A known university is stored by id with its full name, and a typed name
// like "UIUC" is recognized as the university it means.
function cleanProfile(name: unknown, university: unknown, universityId: unknown): Profile {
  const known =
    findUniversity(typeof universityId === 'string' ? universityId : undefined) ??
    universityFromName(cleanField(university))
  return known
    ? { name: cleanField(name), university: known.name, universityId: known.id }
    : { name: cleanField(name), university: cleanField(university) }
}

// Sent on window whenever the profile is saved, so screens already showing
// the university (an open roadmap step) update straight away.
export const PROFILE_CHANGED = 'dhruvast-profile-changed'

export function loadProfile(): Profile {
  const data = readJson(PROFILE_KEY)
  if (!data || typeof data !== 'object') return EMPTY_PROFILE
  const saved = data as Record<string, unknown>
  return cleanProfile(saved.name, saved.university, saved.universityId)
}

export function saveProfile(profile: Profile): Profile {
  const cleaned = cleanProfile(profile.name, profile.university, profile.universityId)
  writeJson(PROFILE_KEY, cleaned.name || cleaned.university ? cleaned : null)
  window.dispatchEvent(new Event(PROFILE_CHANGED))
  return cleaned
}

export type WeekTotal = {
  // The Monday the week starts on, as "YYYY-MM-DD".
  startKey: string
  minutes: number
}

export type ProfileStats = {
  totalMinutes: number
  sessionCount: number
  streak: number
  // The day of the first logged session, or null before there is one.
  firstDayKey: string | null
  // Oldest first, ending with the current week.
  weeks: WeekTotal[]
}

function mondayOf(date: Date): Date {
  const daysSinceMonday = (date.getDay() + 6) % 7
  return addDays(date, -daysSinceMonday)
}

// How far the student has come: totals, plus minutes in each of the last few
// weeks so they can see their study time change over time.
export function profileStats(sessions: StudySession[], now: Date, weekCount = 6): ProfileStats {
  const thisMonday = mondayOf(now)
  const weeks: WeekTotal[] = []
  for (let i = weekCount - 1; i >= 0; i--) {
    const start = addDays(thisMonday, -7 * i)
    const startKey = toDateKey(start)
    const endKey = toDateKey(addDays(start, 7))
    const minutes = totalMinutes(
      sessions.filter((s) => {
        const day = toDateKey(new Date(s.startedAt))
        return day >= startKey && day < endKey
      }),
    )
    weeks.push({ startKey, minutes })
  }
  const days = sessions.map((s) => toDateKey(new Date(s.startedAt))).sort()
  return {
    totalMinutes: totalMinutes(sessions),
    sessionCount: sessions.length,
    streak: studyStreak(sessions, now),
    firstDayKey: days[0] ?? null,
    weeks,
  }
}

export type UniversityLink = {
  label: string
  url: string
}

// Dhruvast has no list of each university's courses or professors, so instead
// of guessing, each step offers two searches scoped to the student's own
// university: its course pages (which name who teaches them), and lecture
// notes its professors have published.
export function universityLinks(university: string, topic: string): UniversityLink[] {
  const school = university.trim()
  const subject = topic.trim()
  if (!school || !subject) return []
  const search = (query: string) => `https://www.google.com/search?q=${encodeURIComponent(query)}`
  return [
    { label: `Courses and professors for “${subject}”`, url: search(`"${school}" ${subject} course professor`) },
    { label: `Lecture notes on “${subject}”`, url: search(`"${school}" ${subject} lecture notes`) },
  ]
}

// A week's label on the chart: the date it starts, like "Nov 16".
export function weekLabel(startKey: string): string {
  const [year, month, day] = startKey.split('-').map(Number)
  return new Date(year, month - 1, day).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}
