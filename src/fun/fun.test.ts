// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import type { StudySession } from '../study/sessions'
import { FIELD, GAME_SECONDS, PLAYER_Y, loadBestScore, newGame, recordScore, stepGame, type FallingItem, type GameState } from './cometGame'
import { pipLine, pipLogLine } from './pip'
import { skyStars } from './sky'

const still = { direction: 0, targetX: null } as const
const FRAME = 0.02

// Places one item just above the ship, about to reach it.
const withItem = (state: GameState, kind: FallingItem['kind'], x = state.playerX): GameState => ({
  ...state,
  spawnIn: 99,
  items: [{ id: 1, kind, x, y: PLAYER_Y - 12, speed: 100 }],
})

describe('Comet Catch rules', () => {
  it('scores stars and comets that reach the ship', () => {
    expect(stepGame(withItem(newGame(), 'star'), FRAME, still).score).toBe(1)
    expect(stepGame(withItem(newGame(), 'comet'), FRAME, still).score).toBe(5)
  })

  it('takes a life for a rock, and ends the run on the last one', () => {
    const hit = stepGame(withItem(newGame(), 'rock'), FRAME, still)
    expect(hit.lives).toBe(2)
    expect(hit.score).toBe(0)
    expect(stepGame(withItem({ ...newGame(), lives: 1 }, 'rock'), FRAME, still).over).toBe(true)
  })

  it('misses what falls beside the ship, then forgets it off the bottom', () => {
    const start = withItem(newGame(), 'star', 20)
    const missed = stepGame(start, FRAME, still)
    expect(missed.score).toBe(0)
    expect(missed.items).toHaveLength(1)
    const gone = stepGame({ ...missed, items: [{ ...missed.items[0], y: FIELD.height + 40 }] }, FRAME, still)
    expect(gone.items).toHaveLength(0)
  })

  it('keeps the ship inside the field', () => {
    let state = { ...newGame(), spawnIn: 99 }
    for (let i = 0; i < 200; i++) state = stepGame(state, FRAME, { direction: 1, targetX: null })
    expect(state.playerX).toBeLessThanOrEqual(FIELD.width)
    for (let i = 0; i < 200; i++) state = stepGame({ ...state, spawnIn: 99 }, FRAME, { direction: -1, targetX: null })
    expect(state.playerX).toBeGreaterThanOrEqual(0)
  })

  it('ends when time runs out, and a frozen tab can’t skip the clock', () => {
    expect(stepGame(newGame(), 3600, still).elapsed).toBeLessThan(1)
    expect(stepGame({ ...newGame(), elapsed: GAME_SECONDS - 0.01 }, FRAME, still).over).toBe(true)
  })

  it('remembers only the best score', () => {
    expect(loadBestScore()).toBe(0)
    expect(recordScore(12)).toBe(12)
    expect(recordScore(4)).toBe(12)
    expect(loadBestScore()).toBe(12)
    localStorage.setItem('pathfinder-comet-best', 'cheating')
    expect(loadBestScore()).toBe(0)
  })
})

describe('Pip', () => {
  const context = { sessionCount: 3, streak: 0, studiedToday: false, dayNumber: 2 }

  it('introduces itself to someone new, and notices real effort', () => {
    expect(pipLine({ ...context, sessionCount: 0 })).toMatch(/I’m Pip/)
    // Regression (cold-user test, 2026-11-29): it asked for a first session while one ran.
    expect(pipLine({ ...context, sessionCount: 0, studying: true })).toMatch(/Studying now/)
    expect(pipLine({ ...context, streak: 4, studiedToday: true })).toMatch(/4 days in a row/)
    expect(pipLine({ ...context, streak: 1, studiedToday: true })).toMatch(/showed up today/)
    expect(pipLine({ ...context, streak: 3 })).toMatch(/3-day streak/)
    expect(pipLogLine({ sessionCount: 2, streak: 5 })).toMatch(/5-day streak/)
  })
})

describe('the study sky', () => {
  const session = (id: string, minutes: number, stepId?: string): StudySession => ({
    id,
    subject: 'Topic',
    minutes,
    startedAt: '2026-11-01T10:00:00.000Z',
    stepId,
  })

  it('draws one star per session, oldest first, in the same place every time, bigger for longer study', () => {
    const sessions = [session('a', 10), session('b', 90, 'step')]
    const stars = skyStars(sessions)
    expect(stars.map((s) => s.source)).toEqual(['roadmap', 'own'])
    expect(skyStars(sessions)).toEqual(stars)
    expect(stars[0].radius).toBeGreaterThan(stars[1].radius)
  })
})
