// @vitest-environment jsdom
// The owner found three subjects too constraining: most CS goals matched none and
// got an empty preview, or the nearest subject's roadmap under the goal's name.
// A goal the library can't serve now says so and offers a roadmap of one's own.
import { fireEvent, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { loadGoal, saveGoal } from '../library/planner'
import { createExampleRoadmap, goalOf, loadRoadmap, ownResources, saveRoadmap } from '../roadmap/model'
import { renderApp, switchToEdit } from './renderApp'

async function describeGoal(text: string) {
  const user = userEvent.setup()
  const box = screen.getByLabelText('In your own words')
  await user.clear(box)
  await user.click(box)
  await user.paste(text)
  return user
}

const subjectButton = (name: RegExp) => screen.getByRole('button', { name })

describe('a goal outside the library', () => {
  it('says so, and starts a roadmap of the student’s own with the goal at the end', async () => {
    renderApp('/goals')
    const user = await describeGoal('Build an iPhone app')
    expect(screen.getByRole('heading', { name: 'No ready-made path for this yet' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Create this roadmap' })).toBeNull()

    await user.click(screen.getByRole('button', { name: 'Start my own roadmap' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Build an iPhone app' })).toBeTruthy()
    expect(goalOf(loadRoadmap()!)).toBe('Build an iPhone app')
    expect(loadRoadmap()!.steps.map((s) => s.kind)).toEqual(['start', 'step', 'end'])
    expect(loadGoal()).toBeNull()
  })

  it('lets go of a subject the wording had picked once the goal moves outside it', async () => {
    renderApp('/goals')
    await describeGoal('Learn hash tables')
    expect(subjectButton(/^Data Structures & Algorithms/).getAttribute('aria-pressed')).toBe('true')
    await describeGoal('Build an iPhone app')
    expect(subjectButton(/^Data Structures & Algorithms/).getAttribute('aria-pressed')).toBe('false')
    expect(screen.getByRole('heading', { name: 'No ready-made path for this yet' })).toBeTruthy()
  })

  // Regression (the owner, 2026-11-10): with a goal saved from before, the saved
  // subject counted as picked by hand and stayed selected, so "Learn SQL and
  // databases" offered "Create this roadmap" and built a DSA roadmap.
  it('works the same with an earlier goal saved', async () => {
    saveGoal({ statement: 'I want to understand hash tables', subjectId: 'dsa', startLevel: 1, targetLevel: 2 })
    renderApp('/goals')
    await describeGoal('Build an iPhone app')
    expect(subjectButton(/^Data Structures & Algorithms/).getAttribute('aria-pressed')).toBe('false')
    expect(screen.getByRole('heading', { name: 'No ready-made path for this yet' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Create this roadmap' })).toBeNull()
  })

  // Regression (the owner's screenshot, 2026-11-10): the earlier bug had saved
  // "I want to learn SQL" under DSA. Reopening Goals still showed DSA's path.
  it('lets go of a subject an older goal was saved under when its wording doesn’t fit', () => {
    saveGoal({ statement: 'I want to build an iPhone app', subjectId: 'dsa', startLevel: 1, targetLevel: 3 })
    renderApp('/goals')
    expect(subjectButton(/^Data Structures & Algorithms/).getAttribute('aria-pressed')).toBe('false')
    expect(screen.getByRole('heading', { name: 'No ready-made path for this yet' })).toBeTruthy()
  })

  it('keeps a saved subject the student chose themselves, and says it’s the standard path', () => {
    saveGoal({ statement: 'Build an iPhone app', subjectId: 'dsa', startLevel: 1, targetLevel: 2, subjectChosen: true })
    renderApp('/goals')
    expect(subjectButton(/^Data Structures & Algorithms/).getAttribute('aria-pressed')).toBe('true')
    expect(screen.getByText(/standard path, not one built around your goal/)).toBeTruthy()
  })

  it('remembers a subject chosen by hand', async () => {
    renderApp('/goals')
    const user = await describeGoal('Learn hash tables')
    await user.click(subjectButton(/^Data Structures & Algorithms/))
    await user.click(screen.getByRole('button', { name: 'Create this roadmap' }))
    await screen.findByRole('heading', { level: 1 })
    expect(loadGoal()).toMatchObject({ subjectId: 'dsa', subjectChosen: true })
  })

  it('asks before replacing an existing roadmap', async () => {
    saveRoadmap(createExampleRoadmap())
    renderApp('/goals')
    const user = await describeGoal('Build an iPhone app')
    await user.click(screen.getByRole('button', { name: 'Start my own roadmap' }))
    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(goalOf(loadRoadmap()!)).toBe('Understand recursion')
  })

  it('a subject picked by hand anyway is labeled as its standard path', async () => {
    renderApp('/goals')
    const user = await describeGoal('Build an iPhone app')
    await user.click(subjectButton(/^Data Structures & Algorithms/))
    expect(screen.getByText(/standard path, not one built around your goal/)).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Start my own roadmap for this goal instead' })).toBeTruthy()
  })

  it('a goal that names topics in the subject gets no such label', async () => {
    renderApp('/goals')
    await describeGoal('Learn graphs and BFS')
    expect(screen.queryByText(/standard path/)).toBeNull()
  })
})

// Regression (the owner's screenshot, 2026-11-15): 'interview' tied with 'SQL', and
// the tie went to Data Structures.
describe('an interview goal that names a subject', () => {
  it('picks the subject named, not interview prep', async () => {
    renderApp('/goals')
    await describeGoal('I want to ace my SQL interview')
    expect(subjectButton(/^Databases & SQL/).getAttribute('aria-pressed')).toBe('true')
    expect(subjectButton(/^Data Structures & Algorithms/).getAttribute('aria-pressed')).toBe('false')
  })
})

describe('the preview’s resource counts', () => {
  // Regression (cold agent review): the preview counted a topic's own
  // resources (4) while the roadmap step also had purpose and related ones (6).
  // Since 2026-11-29 both count the step's own resources, without the Related
  // ones folded under "Go further", so they also match the step's card.
  it('match the steps the roadmap creates', async () => {
    renderApp('/goals')
    const user = await describeGoal('Prepare for coding interviews with hash tables')
    const item = screen.getByText('Hash tables', { selector: 'li', exact: false })
    const shown = Number(item.textContent!.match(/(\d+) free resources?/)![1])
    await user.click(screen.getByRole('button', { name: 'Create this roadmap' }))
    await screen.findByRole('heading', { level: 1 })
    const step = loadRoadmap()!.steps.find((s) => s.title === 'Hash tables')!
    expect(shown).toBe(ownResources(step).length)
  })
})

describe('rewriting the goal on the roadmap', () => {
  it('won’t rebuild a goal outside the library into the previous subject', async () => {
    saveGoal({ statement: 'Understand recursion', subjectId: 'dsa', startLevel: 1, targetLevel: 2 })
    saveRoadmap(createExampleRoadmap())
    const user = userEvent.setup()
    renderApp('/roadmap')
    await switchToEdit()
    // A plain click: a full simulated press reaches the canvas's zoom handler,
    // which needs a real browser window.
    fireEvent.click(await screen.findByText('Understand recursion', { selector: '.roadmap-node-title' }))
    const goal = screen.getByLabelText('Your goal')
    await user.clear(goal)
    await user.click(goal)
    await user.paste('Build an iPhone app')
    expect(screen.getByText(/No subject in the library matches this goal yet/)).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Rebuild roadmap' })).toBeNull()
  })
})
