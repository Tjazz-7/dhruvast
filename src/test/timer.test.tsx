// @vitest-environment jsdom
import { act, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { saveActiveSession } from '../study/sessions'
import { renderApp } from './renderApp'

// The owner asked for the sidebar timer to be an analog clock: seconds elapsing
// in real time, with the minutes elapsed as a number above it.
describe('the sidebar’s study clock', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  function startedAgo(minutes: number, seconds: number) {
    vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval', 'requestAnimationFrame', 'cancelAnimationFrame'] })
    vi.setSystemTime(new Date(2026, 10, 3, 15, 0, 0))
    saveActiveSession({ subject: 'Chemistry', startedAt: Date.now() - (minutes * 60 + seconds) * 1000, plannedMinutes: 25 })
    renderApp('/')
    return within(screen.getByRole('timer'))
  }

  const secondHandAngle = (clock: HTMLElement) =>
    clock.querySelector('.study-clock-second')?.getAttribute('transform')

  it('shows the seconds on an analog clock, with the minutes elapsed above it', () => {
    const timer = startedAgo(12, 30)
    const minutes = timer.getByText('12 min')
    const clock = timer.getByRole('img', { name: '12 minutes 30 seconds studied' })
    // 30 seconds: the second hand points straight down.
    expect(secondHandAngle(clock)).toBe('rotate(180 50 50)')
    expect(minutes.compareDocumentPosition(clock) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('moves the second hand in real time, and counts up the minutes', () => {
    const timer = startedAgo(12, 30)
    act(() => vi.advanceTimersByTime(5000))
    const clock = timer.getByRole('img', { name: '12 minutes 35 seconds studied' })
    expect(secondHandAngle(clock)).toBe('rotate(210 50 50)')

    act(() => vi.advanceTimersByTime(25_000))
    expect(timer.getByText('13 min')).toBeTruthy()
    expect(secondHandAngle(timer.getByRole('img', { name: '13 minutes 0 seconds studied' }))).toBe('rotate(0 50 50)')
  })

  // Regression (cold agent review): for the first minute it said "0 min", so
  // a new session looked frozen.
  it('counts seconds during the first minute', () => {
    const timer = startedAgo(0, 42)
    expect(timer.getByText('42 sec')).toBeTruthy()
    act(() => vi.advanceTimersByTime(18_000))
    expect(timer.getByText('1 min')).toBeTruthy()
  })

  // The owner asked for smoother movement: the hand follows the time each
  // animation frame, not only on the whole second.
  it('sweeps smoothly between seconds', () => {
    const timer = startedAgo(0, 10)
    // Half a second on, animation frames have moved the hand to about 10.5
    // seconds (63°) — between the whole-second marks at 60° and 66°.
    act(() => vi.advanceTimersByTime(500))
    const angle = Number(secondHandAngle(timer.getByRole('img'))!.match(/rotate\(([\d.]+)/)![1])
    expect(angle).toBeGreaterThan(62)
    expect(angle).toBeLessThan(64)
  })

  // On a phone or in a short window the stylesheet swaps the clock for this
  // digital count (the test browser has no screen to measure, so the swap
  // itself was checked in a real browser at several sizes).
  it('also keeps a digital count of the same time', () => {
    const timer = startedAgo(12, 30)
    expect(timer.getByText('12:30')).toBeTruthy()
  })
})
