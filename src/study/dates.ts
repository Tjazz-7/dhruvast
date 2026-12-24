// Calendar dates as "YYYY-MM-DD" strings in the student's own time zone, so
// "today" and "this week" match their wall clock rather than UTC.

export function toDateKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

// Rejects impossible dates like 2026-02-30 instead of letting Date roll them
// over into March.
export function parseDateKey(key: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key.trim())
  if (!match) return null
  const [year, month, day] = match.slice(1).map(Number)
  return makeDate(year, month, day)
}

function makeDate(year: number, month: number, day: number): Date | null {
  if (!Number.isInteger(year) || year < 1900 || year > 2200) return null
  const date = new Date(year, month - 1, day)
  const valid = date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day
  return valid ? date : null
}

export function addDays(date: Date, days: number): Date {
  const next = new Date(date)
  next.setDate(next.getDate() + days)
  return next
}

export function formatDateKey(dateKey: string): string {
  const date = parseDateKey(dateKey)
  return date
    ? date.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })
    : dateKey
}
