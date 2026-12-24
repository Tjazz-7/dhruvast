// @vitest-environment jsdom
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { createExampleRoadmap, saveRoadmap } from '../roadmap/model'
import { toDateKey } from '../study/dates'
import { renderApp } from './renderApp'

const PAGE_HEADINGS: [string, string][] = [
  ['/', 'What do you want to understand next?'],
  ['/goals', 'What do you want to achieve?'],
  ['/roadmap', 'Where do you want to end up?'],
  ['/log', 'Study log'],
  ['/feed', 'Your feed'],
  ['/a-page-that-does-not-exist', 'What do you want to understand next?'],
]

const STORAGE_KEYS = [
  'pathfinder-roadmap-v2',
  'pathfinder-goal',
  'pathfinder-sessions',
  'pathfinder-active-session',
  'pathfinder-folders',
  'pathfinder-feed',
]

const daysFromToday = (days: number) => {
  const date = new Date()
  date.setDate(date.getDate() + days)
  return toDateKey(date)
}

describe('every page loads', () => {
  it.each(PAGE_HEADINGS)('%s with nothing saved yet', async (path, heading) => {
    renderApp(path)
    expect(await screen.findByRole('heading', { level: 1, name: heading })).toBeTruthy()
  })

  // Saved data can be corrupted, hand-edited, or left from an older version.
  // Every kind of garbage should be ignored, never crash a page.
  it.each([
    ['broken JSON', '{not json'],
    ['a bare number', '42'],
    ['null', 'null'],
    ['an empty list', '[]'],
    ['the wrong shape', '{"steps":[1,2],"links":"x","subjectId":"nope","startLevel":9}'],
    ['a list of junk', '[{"id":3},null,"text",{"subject":"x","minutes":-5,"startedAt":"never"}]'],
  ])('with %s in every saved slot', async (_label, garbage) => {
    for (const [path, heading] of PAGE_HEADINGS) {
      for (const key of STORAGE_KEYS) localStorage.setItem(key, garbage)
      const { unmount } = renderApp(path)
      expect(await screen.findByRole('heading', { level: 1, name: heading })).toBeTruthy()
      unmount()
    }
  })
})

// The owner asked for Midnight to be the only theme (2026-11-15), after Starlight
// and Eclipse were replaced by Midnight and Dawn.
describe('one theme', () => {
  it('offers no theme switcher', () => {
    renderApp('/')
    expect(screen.queryByRole('group', { name: 'Theme' })).toBeNull()
    expect(screen.queryByRole('button', { name: /Midnight|Dawn|Starlight|Eclipse/ })).toBeNull()
  })

  it('ignores a theme saved by an older version', async () => {
    localStorage.setItem('pathfinder-theme', 'light')
    renderApp('/')
    expect(await screen.findByRole('heading', { level: 1 })).toBeTruthy()
    expect(document.documentElement.dataset.theme).toBeUndefined()
  })
})

describe('Study log page', () => {
  it('rejects bad manual time entries and logs a good one', async () => {
    const user = userEvent.setup()
    renderApp('/log')
    const form = screen.getByRole('heading', { name: 'Log time you studied elsewhere' }).closest('form')!
    const log = within(form)
    const submit = () => user.click(log.getByRole('button', { name: 'Log time' }))
    const minutes = log.getByLabelText('Minutes')

    await submit()
    expect(log.getByRole('alert').textContent).toMatch(/folder a name/)

    await user.type(log.getByLabelText('New folder name'), 'Chemistry')
    for (const [bad, message] of [
      ['abc', /whole number/],
      ['-30', /whole number/],
      ['0', /at least 1 minute/],
      ['999', /over 12 hours/],
    ] as const) {
      await user.clear(minutes)
      await user.type(minutes, bad)
      await submit()
      expect(log.getByRole('alert').textContent).toMatch(message)
    }

    await user.clear(minutes)
    await user.type(minutes, '45')
    const date = log.getByLabelText('Date')
    await user.clear(date)
    await user.type(date, daysFromToday(3))
    await submit()
    expect(log.getByRole('alert').textContent).toMatch(/hasn’t happened yet/)

    await user.clear(date)
    await user.type(date, daysFromToday(0))
    await submit()
    expect(log.getByRole('status').textContent).toBe('Logged 45m in Chemistry.')
    expect(screen.getByRole('region', { name: 'Off the Map' }).textContent).toMatch(/Chemistry/)
    expect(screen.getByRole('group', { name: 'All study hours' }).textContent).toMatch(/^All study45m/)
  })

  it('won’t start a session without a folder name, and shows a running one everywhere', async () => {
    const user = userEvent.setup()
    renderApp('/log')
    await user.click(screen.getByRole('button', { name: /No session running/ }))
    const subject = within(screen.getByRole('dialog')).getByLabelText('New folder name')
    await user.click(screen.getByRole('button', { name: 'Start' }))
    expect(screen.getByText('Give the folder a name.')).toBeTruthy()

    await user.type(subject, 'Algorithms')
    await user.click(screen.getByRole('button', { name: 'Start' }))
    // In the first minute, stopping cancels, and the button says so.
    expect(screen.getByRole('button', { name: 'Cancel (under a minute)' })).toBeTruthy()
    expect(document.title).toMatch(/^25:00 · Algorithms/)

    await user.click(screen.getByRole('button', { name: 'Cancel (under a minute)' }))
    expect(screen.getByRole('status').textContent).toMatch(/Not saved/)
    expect(localStorage.getItem('pathfinder-sessions')).toBe('[]')
  })
})

describe('sections work together', () => {
  it('builds a roadmap from a goal and opens it', async () => {
    const user = userEvent.setup()
    renderApp('/goals')
    await user.type(screen.getByLabelText('In your own words'), 'I want to understand hash tables')
    expect(screen.getByText(/Built around what your goal names/).textContent).toMatch(/Hash tables/)
    await user.click(screen.getByRole('button', { name: 'Create this roadmap' }))
    expect(
      await screen.findByRole('heading', { level: 1, name: 'I want to understand hash tables' }),
    ).toBeTruthy()
    expect(JSON.parse(localStorage.getItem('pathfinder-goal')!).subjectId).toBe('dsa')
  })

  it('suggests the next unstudied roadmap step on Home', () => {
    saveRoadmap(createExampleRoadmap())
    renderApp('/')
    expect(screen.getByRole('region', { name: 'What recursion is' }).textContent).toMatch(/Today’s step/)
  })
})
