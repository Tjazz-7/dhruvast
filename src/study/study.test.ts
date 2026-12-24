import { describe, expect, it } from 'vitest'
import { parseDateKey } from './dates'
import {
  formatMinutes,
  minutesByStep,
  sessionsInLastDays,
  studyStreak,
} from './progress'
import {
  elapsedMinutes,
  finishSession,
  formatClock,
  remainingSeconds,
  stopLabel,
  validateManualLog,
  validateSubject,
  type ActiveSession,
  type StudySession,
} from './sessions'

// A fixed "now": Sunday 25 Oct 2026, 3pm local time.
const NOW = new Date(2026, 9, 25, 15, 0, 0)

const session = (subject: string, minutes: number, daysAgo: number, stepId?: string): StudySession => ({
  id: `${subject}-${daysAgo}-${minutes}`,
  subject,
  minutes,
  startedAt: new Date(2026, 9, 25 - daysAgo, 10).toISOString(),
  ...(stepId ? { stepId } : {}),
})

describe('dates', () => {
  it('rejects impossible and malformed dates', () => {
    expect(parseDateKey('2026-02-30')).toBeNull()
    expect(parseDateKey('2026-13-01')).toBeNull()
    expect(parseDateKey('26-10-25')).toBeNull()
    expect(parseDateKey('not a date')).toBeNull()
    expect(parseDateKey('')).toBeNull()
    expect(parseDateKey('2028-02-29')).not.toBeNull()
  })
})

describe('study sessions', () => {
  const active: ActiveSession = { subject: 'Chemistry', startedAt: NOW.getTime(), plannedMinutes: 25 }

  it('counts down and never goes below zero', () => {
    expect(remainingSeconds(active, NOW.getTime())).toBe(25 * 60)
    expect(remainingSeconds(active, NOW.getTime() + 10 * 60_000)).toBe(15 * 60)
    expect(remainingSeconds(active, NOW.getTime() + 99 * 60_000)).toBe(0)
    expect(formatClock(25 * 60)).toBe('25:00')
    expect(formatClock(61)).toBe('01:01')
  })

  it('logs the time actually studied, capped at the planned length', () => {
    expect(elapsedMinutes(active, NOW.getTime() + 12 * 60_000 + 30_000)).toBe(12)
    expect(finishSession(active, NOW.getTime() + 40 * 60_000)?.minutes).toBe(25)
  })

  it('ignores a session stopped within the first minute, and the stop button says so', () => {
    expect(finishSession(active, NOW.getTime() + 30_000)).toBeNull()
    expect(stopLabel(active, NOW.getTime() + 10_000)).toBe('Cancel (under a minute)')
    expect(stopLabel(active, NOW.getTime() + 59_999)).toBe('Cancel (under a minute)')
    expect(stopLabel(active, NOW.getTime() + 60_000)).toBe('Stop and save')
  })

  it('handles a clock that moved backwards without negative time', () => {
    expect(elapsedMinutes(active, NOW.getTime() - 60_000)).toBe(0)
  })

  it('rejects blank and overlong subjects', () => {
    expect(validateSubject('   ')).not.toBeNull()
    expect(validateSubject('x'.repeat(81))).not.toBeNull()
    expect(validateSubject('Algorithms')).toBeNull()
  })
})

describe('validateManualLog', () => {
  const log = (minutes: string, date = '2026-10-24', subject = 'Chemistry') =>
    validateManualLog({ subject, minutes, date }, NOW)

  it('accepts a normal entry', () => {
    const result = log('45')
    expect('session' in result && result.session.minutes).toBe(45)
  })

  it.each([
    ['0', 'zero'],
    ['-30', 'negative'],
    ['1.5', 'fractional'],
    ['abc', 'text'],
    ['', 'empty'],
    ['1e3', 'scientific notation'],
    ['721', 'over 12 hours'],
  ])('rejects %s minutes (%s)', (minutes) => {
    expect('error' in log(minutes)).toBe(true)
  })

  it('rejects future dates, impossible dates, and missing subjects', () => {
    expect('error' in log('30', '2026-10-26')).toBe(true)
    expect('error' in log('30', '2026-02-30')).toBe(true)
    expect('error' in log('30', '')).toBe(true)
    expect('error' in log('30', '2026-10-24', '  ')).toBe(true)
  })

  it('trims whitespace around a valid entry', () => {
    const result = validateManualLog({ subject: '  Chemistry ', minutes: ' 30 ', date: '2026-10-25' }, NOW)
    expect('session' in result && result.session.subject).toBe('Chemistry')
  })
})

describe('progress', () => {
  const sessions = [
    session('Chemistry', 30, 0, 'step-a'),
    session('chemistry ', 20, 1, 'step-a'),
    session('Machine Learning', 50, 1),
    session('Chemistry', 15, 3, 'step-b'),
    session('History', 60, 10),
  ]

  it('formats durations', () => {
    expect(formatMinutes(0)).toBe('0m')
    expect(formatMinutes(45)).toBe('45m')
    expect(formatMinutes(60)).toBe('1h')
    expect(formatMinutes(125)).toBe('2h 05m')
  })

  it('limits "this week" to the last 7 calendar days', () => {
    const week = sessionsInLastDays(sessions, 7, NOW)
    expect(week.some((s) => s.subject === 'History')).toBe(false)
    expect(week).toHaveLength(4)
  })

  it('totals time per roadmap step', () => {
    const steps = minutesByStep(sessions)
    expect(steps.get('step-a')).toBe(50)
    expect(steps.get('step-b')).toBe(15)
  })

  it('counts a streak that ends today or yesterday, and stops at a gap', () => {
    expect(studyStreak(sessions, NOW)).toBe(2)
    expect(studyStreak([session('Chemistry', 10, 1), session('Chemistry', 10, 2)], NOW)).toBe(2)
    expect(studyStreak([session('Chemistry', 10, 2)], NOW)).toBe(0)
    expect(studyStreak([], NOW)).toBe(0)
  })
})
