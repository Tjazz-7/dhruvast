// @vitest-environment jsdom
// Whole journeys a student takes across the app, checking that the sections
// that should be connected are, and that every "are you sure?" works.
import { fireEvent, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { loadGoal, saveGoal } from '../library/planner'
import { createExampleRoadmap, loadRoadmap, saveRoadmap, topicSteps } from '../roadmap/model'
import { loadSessions, saveActiveSession, saveSessions } from '../study/sessions'
import { renderApp, switchToEdit } from './renderApp'

async function typeGoal(text: string) {
  const user = userEvent.setup()
  const box = screen.getByLabelText('In your own words')
  await user.clear(box)
  await user.click(box)
  await user.paste(text)
  return user
}

describe('creating a roadmap from Goals', () => {
  // Regression: with a roadmap already saved, Create relied on the browser's
  // confirm popup. Where that popup is blocked (like an embedded browser),
  // it answered "no" silently: no new roadmap and no move to the Roadmap page.
  it('asks in the page before replacing a roadmap, then opens the new one', async () => {
    saveRoadmap(createExampleRoadmap())
    renderApp('/goals')
    const user = await typeGoal('prepare for the USACO competition')
    await user.click(screen.getByRole('button', { name: 'Create this roadmap' }))

    const confirm = within(screen.getByRole('group', { name: 'Confirm' }))
    expect(confirm.getByText(/replaces your current roadmap/)).toBeTruthy()
    await user.click(confirm.getByRole('button', { name: 'Replace my roadmap' }))

    expect(
      await screen.findByRole('heading', { level: 1, name: 'prepare for the USACO competition' }),
    ).toBeTruthy()
    expect(loadRoadmap()!.steps.find((s) => s.kind === 'end')!.title).toBe('prepare for the USACO competition')
    expect(loadGoal()).toMatchObject({ subjectId: 'dsa', purpose: 'compete' })
  })

  it('keeps the old roadmap, and stays on Goals, when the student cancels', async () => {
    const existing = createExampleRoadmap()
    saveRoadmap(existing)
    renderApp('/goals')
    const user = await typeGoal('I want to understand graphs')
    await user.click(screen.getByRole('button', { name: 'Create this roadmap' }))
    await user.click(screen.getByRole('button', { name: 'Cancel' }))

    expect(screen.getByRole('heading', { level: 1, name: 'What do you want to achieve?' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Create this roadmap' })).toBeTruthy()
    expect(loadRoadmap()!.steps.map((s) => s.id)).toEqual(existing.steps.map((s) => s.id))
  })

  it('Escape closes the question without doing anything', async () => {
    saveRoadmap(createExampleRoadmap())
    renderApp('/goals')
    const user = await typeGoal('I want to understand graphs')
    await user.click(screen.getByRole('button', { name: 'Create this roadmap' }))
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('group', { name: 'Confirm' })).toBeNull()
    expect(loadGoal()).toBeNull()
  })
})

describe('a first-time student’s journey', () => {
  it('goes Home → goal → roadmap → studies a step → sees the time in the Study log and on Home', async () => {
    const user = userEvent.setup()
    renderApp('/')

    // Home points a new student to one place.
    await user.click(screen.getByRole('link', { name: 'Set your first goal' }))
    expect(screen.getByRole('heading', { level: 1, name: 'What do you want to achieve?' })).toBeTruthy()

    // No roadmap yet, so Create goes straight there without asking.
    await typeGoal('I want to understand hash tables')
    await user.click(screen.getByRole('button', { name: 'Create this roadmap' }))
    expect(
      await screen.findByRole('heading', { level: 1, name: 'I want to understand hash tables' }),
    ).toBeTruthy()

    // Study the step; the sidebar timer shows it on every page.
    fireEvent.click(await screen.findByText('Hash tables', { selector: '.roadmap-node-title' }))
    const panel = within(screen.getByRole('complementary', { name: 'Step details' }))
    await user.click(panel.getByRole('button', { name: 'Start studying' }))
    await user.click(screen.getByRole('button', { name: 'Start' }))
    expect(screen.getByRole('timer').textContent).toMatch(/Hash tables/)

    await user.click(screen.getByRole('link', { name: /Study log/ }))
    expect(screen.getByRole('timer').textContent).toMatch(/Data Structures & Algorithms/)
  })

  it('saves a stopped session to the Study log and Home, credited to the roadmap step', async () => {
    const roadmap = createExampleRoadmap()
    saveRoadmap(roadmap)
    const step = topicSteps(roadmap)[0]
    saveActiveSession({
      subject: 'Chemistry',
      startedAt: Date.now() - 30 * 60_000,
      plannedMinutes: 45,
      stepId: step.id,
      stepTitle: step.title,
    })
    const user = userEvent.setup()
    renderApp('/log')
    await user.click(within(screen.getByRole('timer')).getByRole('button', { name: 'Stop and save' }))

    expect(screen.getByRole('status').textContent).toMatch(/30m of Chemistry/)
    expect(loadSessions()).toEqual([expect.objectContaining({ subject: 'Chemistry', minutes: 30, stepId: step.id })])
    expect(document.body.textContent).toMatch(/Chemistry/)

    await user.click(screen.getByRole('link', { name: /^Home/ }))
    expect(screen.getByRole('link', { name: /30m studied/ }).getAttribute('href')).toBe('/log')
  })
})

describe('stopping a session in its first minute', () => {
  // Regression: stopping after ~10 seconds said "Stop and save", then quietly
  // saved nothing. The button and the sidebar now say what happens.
  it('says it will cancel, then says it wasn’t saved', async () => {
    saveActiveSession({ subject: 'Chemistry', startedAt: Date.now() - 10_000, plannedMinutes: 25 })
    const user = userEvent.setup()
    renderApp('/')
    const timer = within(screen.getByRole('timer'))
    await user.click(timer.getByRole('button', { name: 'Cancel (under a minute)' }))

    const status = screen.getByRole('status')
    expect(status.textContent).toMatch(/Not saved/)
    expect(status.textContent).toMatch(/under a minute/)
    expect(loadSessions()).toEqual([])

    await user.click(within(status).getByRole('button', { name: 'Dismiss' }))
    expect(screen.getByRole('button', { name: /No session running/ })).toBeTruthy()
  })

  it('says Stop and save, and saves, once a minute has passed', async () => {
    saveActiveSession({ subject: 'Chemistry', startedAt: Date.now() - 61_000, plannedMinutes: 25 })
    const user = userEvent.setup()
    renderApp('/log')
    expect(screen.queryByRole('button', { name: 'Cancel (under a minute)' })).toBeNull()
    await user.click(within(screen.getByRole('timer')).getByRole('button', { name: 'Stop and save' }))
    expect(loadSessions()).toEqual([expect.objectContaining({ subject: 'Chemistry', minutes: 1 })])
  })
})

describe('adding to the roadmap happens on its arrows', () => {
  it('the step panel no longer repeats the add buttons', async () => {
    saveRoadmap(createExampleRoadmap())
    renderApp('/roadmap')
    fireEvent.click(await screen.findByText('What recursion is', { selector: '.roadmap-node-title' }))
    const panel = within(screen.getByRole('complementary', { name: 'Step details' }))
    expect(panel.queryByRole('button', { name: /Add a (step|decision)/ })).toBeNull()
  })
})

describe('pages and panels open at their top', () => {
  // Regression: the page area kept its scroll position between pages, so
  // the Study log could open halfway down after scrolling Goals.
  it('a new page starts at the top, not where the last one was scrolled', async () => {
    const user = userEvent.setup()
    renderApp('/goals')
    const main = screen.getByRole('main')
    const scrollTo = vi.fn()
    main.scrollTo = scrollTo
    await user.click(within(screen.getByRole('navigation')).getByRole('link', { name: /^Study log/ }))
    expect(scrollTo).toHaveBeenCalledWith({ top: 0 })
  })

  // Regression: the step panel kept its scroll position, so the next step's
  // details opened partway down.
  it('each step’s details start at the top', async () => {
    saveRoadmap(createExampleRoadmap())
    renderApp('/roadmap')
    fireEvent.click(await screen.findByText('What recursion is', { selector: '.roadmap-node-title' }))
    const panel = screen.getByRole('complementary', { name: 'Step details' })
    const scrollTo = vi.fn()
    panel.scrollTo = scrollTo
    fireEvent.click(screen.getByText('The call stack', { selector: '.roadmap-node-title' }))
    expect(scrollTo).toHaveBeenCalledWith({ top: 0 })
  })
})

describe('the sidebar reaches every section', () => {
  it.each([
    ['Goals', 'What do you want to achieve?'],
    ['Roadmap', 'Where do you want to end up?'],
    ['Study log', 'Study log'],
    ['Feed', 'Your feed'],
    ['Home', 'What do you want to understand next?'],
  ])('%s', async (link, heading) => {
    const user = userEvent.setup()
    renderApp(link === 'Home' ? '/log' : '/')
    const nav = within(screen.getByRole('navigation'))
    await user.click(nav.getByRole('link', { name: new RegExp(`^${link}`) }))
    expect(await screen.findByRole('heading', { level: 1, name: heading })).toBeTruthy()
  })
})

describe('the sections stay connected', () => {
  it('the Feed picks up what’s on the roadmap', async () => {
    saveRoadmap(createExampleRoadmap())
    renderApp('/feed')
    expect(document.body.textContent).toMatch(/Connected to “What recursion is” on your roadmap/)
  })

  it('roadmap time and folder time stay apart from Home to the Study log', async () => {
    const roadmap = createExampleRoadmap()
    saveRoadmap(roadmap)
    const step = topicSteps(roadmap)[0]
    const startedAt = new Date().toISOString()
    saveSessions([
      { id: 'map', subject: 'Algorithms', minutes: 40, startedAt, stepId: step.id, stepTitle: step.title },
      { id: 'own', subject: 'Piano', minutes: 25, startedAt },
    ])
    const user = userEvent.setup()
    renderApp('/')
    expect(screen.getByRole('link', { name: /1h 05m studied/ })).toBeTruthy()
    await user.click(within(screen.getByRole('navigation')).getByRole('link', { name: /^Study log/ }))
    expect(screen.getByRole('button', { name: /Piano/ }).textContent).toMatch(/25m/)
    expect(document.body.textContent).toMatch(/40m/)
    expect(loadSessions().find((s) => s.id === 'own')!.folderId).toBeTruthy()
    expect(loadSessions().find((s) => s.id === 'map')!.folderId).toBeUndefined()
  })
})

describe('damaged saved data never takes the app down', () => {
  const keys = ['sessions', 'active-session', 'roadmap-v2', 'goal', 'folders', 'feed', 'comet-best', 'learning-mode']
  const damage = ['not json', '{"unexpected":true}', '[1,null,"x"]', 'null', '42']

  it.each(damage.flatMap((value) => ['/', '/goals', '/roadmap', '/log', '/feed'].map((path) => [path, value] as const)))(
    '%s with every value set to %s',
    async (path, value) => {
      for (const key of keys) localStorage.setItem(`pathfinder-${key}`, value)
      renderApp(path)
      expect(await screen.findByRole('heading', { level: 1 })).toBeTruthy()
    },
  )
})

describe('every “are you sure?” works in the page', () => {
  it('Roadmap: starting over deletes the roadmap only after confirming', async () => {
    saveRoadmap(createExampleRoadmap())
    const user = userEvent.setup()
    renderApp('/roadmap')
    await user.click(await screen.findByRole('button', { name: 'Start a new roadmap' }))
    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(loadRoadmap()).not.toBeNull()

    await user.click(screen.getByRole('button', { name: 'Start a new roadmap' }))
    await user.click(screen.getByRole('button', { name: 'Delete and start over' }))
    expect(loadRoadmap()).toBeNull()
    expect(await screen.findByRole('heading', { level: 1, name: 'Where do you want to end up?' })).toBeTruthy()
  })

  it('Roadmap: deleting a plain step needs no question; a checkpoint with a branch asks first', async () => {
    const roadmap = createExampleRoadmap()
    saveRoadmap(roadmap)
    const user = userEvent.setup()
    renderApp('/roadmap')
    await switchToEdit()

    fireEvent.click(await screen.findByText('What recursion is', { selector: '.roadmap-node-title' }))
    await user.click(screen.getByRole('button', { name: 'Delete step' }))
    expect(loadRoadmap()!.steps.map((s) => s.title)).not.toContain('What recursion is')

    const decision = roadmap.steps.find((s) => s.kind === 'decision')!
    fireEvent.click(await screen.findByText(decision.title, { selector: '.roadmap-node-title' }))
    await user.click(screen.getByRole('button', { name: 'Delete decision' }))
    expect(screen.getByRole('group', { name: 'Confirm' }).textContent).toMatch(/also removes/)
    await user.click(screen.getByRole('button', { name: 'Delete anyway' }))
    expect(loadRoadmap()!.steps.map((s) => s.title)).not.toContain(decision.title)
  })

  // Regression: "Leads to" could silently cut steps off the path.
  it('Roadmap: re-pointing a branch that would cut steps off asks first, and marks them', async () => {
    const roadmap = createExampleRoadmap()
    saveRoadmap(roadmap)
    const user = userEvent.setup()
    renderApp('/roadmap')
    await switchToEdit()
    const decision = roadmap.steps.find((s) => s.kind === 'decision')!
    fireEvent.click(await screen.findByText(decision.title, { selector: '.roadmap-node-title' }))
    const panel = within(screen.getByRole('complementary', { name: 'Step details' }))
    const yesTarget = roadmap.steps.find(
      (s) => s.id === roadmap.links.find((l) => l.from === decision.id && l.label === 'Yes')!.to,
    )!
    const notYetSelect = panel.getAllByLabelText('Leads to')[
      roadmap.links.filter((l) => l.from === decision.id).findIndex((l) => l.label === 'Not yet')
    ]

    await user.selectOptions(notYetSelect, yesTarget.title)
    const confirm = within(panel.getByRole('group', { name: 'Confirm' }))
    expect(confirm.getByText(/“Trace small examples” with no way in/)).toBeTruthy()
    await user.click(confirm.getByRole('button', { name: 'Cancel' }))
    expect(loadRoadmap()!.links).toEqual(roadmap.links)

    await user.selectOptions(notYetSelect, yesTarget.title)
    await user.click(panel.getByRole('button', { name: 'Change it' }))
    expect(loadRoadmap()!.steps.map((s) => s.title)).toContain('Trace small examples')
    const setAside = screen.getByText('Trace small examples', { selector: '.roadmap-node-title' }).closest('.roadmap-node')!
    expect(setAside.className).toMatch(/disconnected/)
    expect(setAside.textContent).toMatch(/Not connected/)
  })

  it('Study log: deleting a session asks first', async () => {
    saveSessions([{ id: 's1', subject: 'Chemistry', minutes: 40, startedAt: new Date().toISOString() }])
    const user = userEvent.setup()
    renderApp('/log')
    await user.click(screen.getByRole('button', { name: /Chemistry/ }))
    await user.click(screen.getByRole('button', { name: 'Delete 40m of Chemistry' }))
    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(loadSessions()).toHaveLength(1)
    await user.click(screen.getByRole('button', { name: 'Delete 40m of Chemistry' }))
    await user.click(screen.getByRole('button', { name: 'Delete' }))
    expect(loadSessions()).toHaveLength(0)
  })

  it('Goals: a goal rewritten on the roadmap rebuilds it only after confirming', async () => {
    saveGoal({ statement: 'Understand recursion', subjectId: 'dsa', startLevel: 1, targetLevel: 1 })
    saveRoadmap(createExampleRoadmap())
    const user = userEvent.setup()
    renderApp('/roadmap')
    await switchToEdit()
    fireEvent.click(await screen.findByText('Understand recursion', { selector: '.roadmap-node-title' }))
    const panel = within(screen.getByRole('complementary', { name: 'Step details' }))
    const goal = panel.getByLabelText('Your goal')
    await user.clear(goal)
    await user.click(goal)
    await user.paste('I want to compete in USACO')
    await user.click(panel.getByRole('button', { name: 'Rebuild roadmap' }))
    await user.click(panel.getByRole('button', { name: 'Rebuild it' }))
    expect(loadRoadmap()!.steps.map((s) => s.title)).toContain('How programming contests work')
    expect(loadGoal()).toMatchObject({ statement: 'I want to compete in USACO', purpose: 'compete' })
  })
})
