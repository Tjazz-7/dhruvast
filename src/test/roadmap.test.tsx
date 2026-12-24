// @vitest-environment jsdom
import { fireEvent, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { loadGoal, planRoadmap, saveGoal } from '../library/planner'
import { createExampleRoadmap, loadRoadmap, saveRoadmap } from '../roadmap/model'
import { loadActiveSession, loadSessions } from '../study/sessions'
import { renderApp, switchToEdit } from './renderApp'

// Steps are selected with a plain click event. A full simulated mouse press
// would also reach the canvas's zoom handler, which reads `event.view` — always
// the window in a real browser, but null in the test browser.
const clickStep = async (title: string) =>
  fireEvent.click(await screen.findByText(title, { selector: '.roadmap-node-title' }))

async function openStep(title: string, { edit = false } = {}) {
  const user = userEvent.setup()
  saveRoadmap(createExampleRoadmap())
  renderApp('/roadmap')
  if (edit) await switchToEdit()
  await clickStep(title)
  const panel = screen.getByRole('complementary', { name: 'Step details' })
  return { user, panel: within(panel) }
}

// The owner found the old "How your roadmap works" panel took too much space and
// said too much; the map now has the full width until a step is opened.
describe('the roadmap tip', () => {
  it('gives the map the full width, with one line of help, until a step is opened', async () => {
    saveRoadmap(createExampleRoadmap())
    renderApp('/roadmap')
    expect(await screen.findByText(/Click a step to see its resources/)).toBeTruthy()
    expect(screen.queryByRole('complementary', { name: 'Step details' })).toBeNull()

    await clickStep('The call stack')
    expect(screen.getByRole('complementary', { name: 'Step details' })).toBeTruthy()
    expect(screen.queryByText(/Click a step to see its resources/)).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(screen.queryByRole('complementary', { name: 'Step details' })).toBeNull()
  })

  it('stays hidden after Got it, even after reopening the app', async () => {
    saveRoadmap(createExampleRoadmap())
    const user = userEvent.setup()
    const first = renderApp('/roadmap')
    await user.click(await screen.findByRole('button', { name: 'Got it' }))
    expect(screen.queryByText(/Click a step to see its resources/)).toBeNull()
    first.unmount()
    renderApp('/roadmap')
    await screen.findByText('The call stack', { selector: '.roadmap-node-title' })
    expect(screen.queryByText(/Click a step to see its resources/)).toBeNull()
  })

  it('brings the details into view on a narrow screen', async () => {
    saveRoadmap(createExampleRoadmap())
    const matchMedia = vi.fn().mockReturnValue({ matches: true })
    vi.stubGlobal('matchMedia', matchMedia)
    const scrollIntoView = vi.fn()
    Element.prototype.scrollIntoView = scrollIntoView
    renderApp('/roadmap')
    await clickStep('The call stack')
    expect(matchMedia).toHaveBeenCalledWith('(max-width: 900px)')
    expect(scrollIntoView.mock.contexts).toContain(screen.getByRole('complementary', { name: 'Step details' }))
    vi.unstubAllGlobals()
  })
})

describe('roadmap step panel', () => {
  it('rejects bad resource links and duplicates, and accepts a real one', async () => {
    const { user, panel } = await openStep('The call stack', { edit: true })
    const add = () => user.click(panel.getByRole('button', { name: 'Add resource' }))
    const name = panel.getByLabelText('Resource name')
    const link = panel.getByLabelText('Resource link')

    await add()
    expect(panel.getByText('Give the resource a name.')).toBeTruthy()

    // Pasting, as a student would with a long link, rather than typing it out.
    const enterLink = async (text: string) => {
      await user.clear(link)
      await user.click(link)
      await user.paste(text)
    }

    await user.type(name, 'My notes')
    for (const bad of ['not a url', 'javascript:alert(1)', 'localhost', 'ftp://files.example.com']) {
      await enterLink(bad)
      await add()
      expect(panel.getByText('That link doesn’t look like a web address.')).toBeTruthy()
    }

    await enterLink('https://www.khanacademy.org/computing/computer-science/algorithms/recursive-algorithms/a/recursion')
    await add()
    expect(panel.getByText('That link is already on this step.')).toBeTruthy()

    await enterLink('ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/')
    await add()
    const added = panel.getByRole('link', { name: 'My notes' })
    expect(added.getAttribute('href')).toBe('https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/')
    expect(added.getAttribute('rel')).toContain('noopener')
  })

  it('starts a study session for the step, shown in the sidebar and counted for the subject', async () => {
    saveGoal({ statement: '', subjectId: 'dsa', startLevel: 1, targetLevel: 1 })
    const { user, panel } = await openStep('The call stack')
    await user.click(panel.getByRole('button', { name: 'Start studying' }))
    await user.click(screen.getByRole('button', { name: 'Start' }))

    expect(panel.getByText(/Studying this step now/)).toBeTruthy()
    const timer = screen.getByRole('timer')
    expect(timer.textContent).toMatch(/Data Structures & Algorithms/)
    expect(timer.textContent).toMatch(/The call stack/)
    expect(loadActiveSession()).toMatchObject({ subject: 'Data Structures & Algorithms', stepTitle: 'The call stack' })
  })

  it('opens a resource in a new tab and starts timing it', async () => {
    const open = vi.spyOn(window, 'open').mockImplementation(() => null)
    const { user, panel } = await openStep('The call stack')
    await user.click(panel.getByRole('button', { name: 'Open & study' }))
    expect(open).toHaveBeenCalledWith(expect.stringContaining('khanacademy.org'), '_blank', 'noopener,noreferrer')
    expect(screen.getByRole('timer').textContent).toMatch(/The call stack/)
    open.mockRestore()
  })

  it('won’t start a second session while one is running', async () => {
    const { user, panel } = await openStep('The call stack')
    await user.click(panel.getByRole('button', { name: 'Start studying' }))
    await user.click(screen.getByRole('button', { name: 'Start' }))
    await clickStep('What recursion is')
    expect((panel.getByRole('button', { name: 'Start studying' }) as HTMLButtonElement).disabled).toBe(true)
    expect(panel.getByText(/Finish your current session/)).toBeTruthy()
  })
})

describe('changing the goal on the roadmap', () => {
  async function rewriteGoal(newGoal: string) {
    const { user, panel } = await openStep('Understand recursion', { edit: true })
    const goalInput = panel.getByLabelText('Your goal')
    await user.clear(goalInput)
    await user.click(goalInput)
    await user.paste(newGoal)
    return { user, panel }
  }

  it('offers to rebuild, and rebuilds the whole roadmap around the new goal', async () => {
    const { user, panel } = await rewriteGoal('I want to understand graphs and shortest paths')

    const offer = within(panel.getByRole('region', { name: 'Rebuild roadmap' }))
    expect(offer.getByText(/Data Structures & Algorithms/)).toBeTruthy()
    await user.click(offer.getByRole('button', { name: 'Rebuild roadmap' }))
    await user.click(offer.getByRole('button', { name: 'Rebuild it' }))

    const titles = loadRoadmap()!.steps.map((s) => s.title)
    expect(titles).toContain('Graphs and traversal')
    expect(titles).not.toContain('Trace small examples')
    expect(loadGoal()).toMatchObject({ statement: 'I want to understand graphs and shortest paths', subjectId: 'dsa' })
    expect(
      await screen.findByRole('heading', { level: 1, name: 'I want to understand graphs and shortest paths' }),
    ).toBeTruthy()
  })

  it('keeps the steps if the student cancels the rebuild', async () => {
    const { user, panel } = await rewriteGoal('I want to understand graphs')
    await user.click(panel.getByRole('button', { name: 'Rebuild roadmap' }))
    await user.click(panel.getByRole('button', { name: 'Cancel' }))
    expect(loadRoadmap()!.steps.map((s) => s.title)).toContain('Trace small examples')
  })

  it('explains when no subject fits, and leaves the steps alone', async () => {
    const { panel } = await rewriteGoal('learn to bake bread')
    expect(panel.getByText(/No subject in the library matches this goal yet/)).toBeTruthy()
    expect(panel.queryByRole('button', { name: 'Rebuild roadmap' })).toBeNull()
    expect(loadRoadmap()!.steps.map((s) => s.title)).toContain('Trace small examples')
  })
})

describe('opening a page never erases saved data it can’t read', () => {
  // Regression: the Roadmap page wrote "no roadmap" back whenever it couldn't
  // read the saved one, deleting it permanently just by being opened.
  it('leaves an unreadable roadmap in place', async () => {
    const unreadable = JSON.stringify({ steps: [{ id: 'a', kind: 'mystery' }], links: [] })
    localStorage.setItem('pathfinder-roadmap-v2', unreadable)
    renderApp('/roadmap')
    expect(await screen.findByRole('heading', { level: 1, name: 'Where do you want to end up?' })).toBeTruthy()
    expect(localStorage.getItem('pathfinder-roadmap-v2')).toBe(unreadable)
  })

  it('still deletes the roadmap when the student chooses to start over', async () => {
    saveRoadmap(createExampleRoadmap())
    renderApp('/roadmap')
    fireEvent.click(await screen.findByRole('button', { name: 'Start a new roadmap' }))
    fireEvent.click(screen.getByRole('button', { name: 'Delete and start over' }))
    expect(localStorage.getItem('pathfinder-roadmap-v2')).toBeNull()
  })
})

describe('saved data that is corrupted or stale is ignored, not trusted', () => {
  const store = (key: string, value: unknown) => localStorage.setItem(key, JSON.stringify(value))

  it('roadmap: missing goal, duplicate ids, or arrows to nowhere', () => {
    const roadmap = createExampleRoadmap()
    store('pathfinder-roadmap-v2', { ...roadmap, steps: roadmap.steps.filter((s) => s.kind !== 'end') })
    expect(loadRoadmap()).toBeNull()
    store('pathfinder-roadmap-v2', { ...roadmap, steps: [...roadmap.steps, roadmap.steps[1]] })
    expect(loadRoadmap()).toBeNull()
    store('pathfinder-roadmap-v2', { ...roadmap, links: [{ id: 'x', from: 'ghost', to: 'ghost', label: '' }] })
    expect(loadRoadmap()).toBeNull()
    store('pathfinder-roadmap-v2', roadmap)
    expect(loadRoadmap()?.steps).toHaveLength(roadmap.steps.length)
  })

  it('goal: drops categories the subject doesn’t have', () => {
    store('pathfinder-goal', {
      statement: 'x',
      subjectId: 'dsa',
      startLevel: 1,
      targetLevel: 2,
      categories: ['Data structures', 'Cooking', 42],
    })
    expect(loadGoal()?.categories).toEqual(['Data structures'])
  })

  it('goal: drops a purpose that is unknown or has nothing for the subject', () => {
    store('pathfinder-goal', { statement: 'x', subjectId: 'dsa', startLevel: 1, targetLevel: 2, purpose: 'astronaut' })
    expect(loadGoal()?.purpose).toBeUndefined()
    store('pathfinder-goal', { statement: 'x', subjectId: 'web', startLevel: 1, targetLevel: 2, purpose: 'interview' })
    expect(loadGoal()?.purpose).toBeUndefined()
    store('pathfinder-goal', { statement: 'x', subjectId: 'dsa', startLevel: 1, targetLevel: 2, purpose: 'interview' })
    expect(loadGoal()?.purpose).toBe('interview')
  })

  it('goal: unknown subject or impossible level', () => {
    store('pathfinder-goal', { statement: 'x', subjectId: 'astrology', startLevel: 1, targetLevel: 2 })
    expect(loadGoal()).toBeNull()
    store('pathfinder-goal', { statement: 'x', subjectId: 'dsa', startLevel: 0, targetLevel: 7 })
    expect(loadGoal()).toBeNull()
  })

  it('sessions: keeps the valid ones and drops the rest', () => {
    store('pathfinder-sessions', [
      { id: 'ok', subject: 'Chemistry', minutes: 30, startedAt: '2026-10-20T10:00:00.000Z' },
      { id: 'neg', subject: 'Chemistry', minutes: -30, startedAt: '2026-10-20T10:00:00.000Z' },
      { id: 'huge', subject: 'Chemistry', minutes: 99999, startedAt: '2026-10-20T10:00:00.000Z' },
      { id: 'date', subject: 'Chemistry', minutes: 30, startedAt: 'yesterday-ish' },
      'not a session',
    ])
    expect(loadSessions().map((s) => s.id)).toEqual(['ok'])
  })

  it('active session with bad fields', () => {
    store('pathfinder-active-session', { subject: 'Chemistry', startedAt: 'now', plannedMinutes: 25 })
    expect(loadActiveSession()).toBeNull()
  })
})

// Regression (cold-user run, 2026-11-15): with "Building something" chosen,
// HTML's step listed an Odin Project to try but still said it had nothing to try.
describe('what a step says it offers', () => {
  it('counts the resources picked for the purpose', async () => {
    saveRoadmap(planRoadmap({ statement: 'Learn HTML', subjectId: 'web', startLevel: 1, targetLevel: 1, purpose: 'build' }))
    renderApp('/roadmap')
    await clickStep('HTML: structuring content')
    const panel = screen.getByRole('complementary', { name: 'Step details' })
    expect(within(panel).getByText('For building projects')).toBeTruthy()
    expect(panel.textContent).not.toMatch(/“Try it” resource here yet/)
  })
})
