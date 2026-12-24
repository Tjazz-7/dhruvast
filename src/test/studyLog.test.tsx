// @vitest-environment jsdom
// The owner asked for study time to be kept in exactly two groups (roadmap hours
// and hours outside it), for those hours to be accurate, and for the
// log to show only what matters.
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { createExampleRoadmap, saveRoadmap, topicSteps } from '../roadmap/model'
import { toDateKey } from '../study/dates'
import { loadSessions, saveActiveSession, saveSessions, type ActiveSession, type StudySession } from '../study/sessions'
import { renderApp } from './renderApp'

const MINUTE = 60_000

const daysAgo = (days: number) => {
  const date = new Date()
  date.setDate(date.getDate() - days)
  date.setHours(12, 0, 0, 0)
  return date
}

const entry = (id: string, subject: string, minutes: number, stepId?: string, days = 0): StudySession => ({
  id,
  subject,
  minutes,
  startedAt: daysAgo(days).toISOString(),
  ...(stepId ? { stepId, stepTitle: subject } : {}),
})

const hours = (label: string) => screen.getByRole('group', { name: `${label} hours` }).textContent
const roadmapColumn = () => within(screen.getByRole('region', { name: 'Roadmap' }))
const ownColumn = () => within(screen.getByRole('region', { name: 'Off the Map' }))

function exampleSteps() {
  const roadmap = createExampleRoadmap()
  saveRoadmap(roadmap)
  return topicSteps(roadmap)
}

// A session that has been running for a while, stopped from the sidebar.
async function stopAfter(elapsedMs: number, session: Partial<ActiveSession> & { subject: string }) {
  saveActiveSession({ plannedMinutes: 45, startedAt: Date.now() - elapsedMs, ...session })
  const user = userEvent.setup()
  renderApp('/log')
  await user.click(within(screen.getByRole('timer')).getByRole('button', { name: 'Stop and save' }))
  return user
}

async function logByHand(user: ReturnType<typeof userEvent.setup>, topic: string, minutes: string) {
  const form = within(screen.getByRole('heading', { name: 'Log time you studied elsewhere' }).closest('form')!)
  await user.type(form.getByLabelText('New folder name'), topic)
  await user.type(form.getByLabelText('Minutes'), minutes)
  await user.click(form.getByRole('button', { name: 'Log time' }))
}

describe('roadmap hours and self-recorded hours stay separate', () => {
  it('a timed roadmap session counts only as Roadmap', async () => {
    const [step] = exampleSteps()
    await stopAfter(30 * MINUTE, { subject: 'Algorithms', stepId: step.id, stepTitle: step.title })

    expect(hours('Roadmap')).toMatch(/^Roadmap30m/)
    expect(hours('Off the Map')).toMatch(/^Off the Map0m/)
    expect(roadmapColumn().getByText(step.title)).toBeTruthy()
    expect(ownColumn().queryByText(step.title)).toBeNull()
  })

  it('time logged by hand counts only as Off the Map', async () => {
    exampleSteps()
    const user = userEvent.setup()
    renderApp('/log')
    await logByHand(user, 'Linear algebra', '45')

    expect(hours('Off the Map')).toMatch(/^Off the Map45m/)
    expect(hours('Roadmap')).toMatch(/^Roadmap0m/)
    expect(ownColumn().getByRole('button', { name: /Linear algebra/, expanded: true })).toBeTruthy()
    expect(ownColumn().getByText(/logged by hand/)).toBeTruthy()
    expect(roadmapColumn().queryByText('Linear algebra')).toBeNull()
  })

  it('a timed session outside the roadmap also counts as Off the Map', async () => {
    exampleSteps()
    await stopAfter(20 * MINUTE, { subject: 'Piano' })
    expect(hours('Off the Map')).toMatch(/^Off the Map20m/)
    expect(hours('Roadmap')).toMatch(/^Roadmap0m/)
  })

  it('a hand-logged topic named like a roadmap step doesn’t become roadmap time', async () => {
    const [step] = exampleSteps()
    const user = userEvent.setup()
    renderApp('/log')
    await logByHand(user, step.title, '25')
    expect(hours('Roadmap')).toMatch(/^Roadmap0m/)
    expect(hours('Off the Map')).toMatch(/^Off the Map25m/)
  })

  it('sessions from the old Course option land in a folder of their own', () => {
    exampleSteps()
    saveSessions([entry('old-course', 'Chemistry', 50)])
    renderApp('/log')
    expect(hours('Off the Map')).toMatch(/50m/)
    expect(ownColumn().getByRole('button', { name: /Chemistry/ })).toBeTruthy()
  })

  it('offers only those two kinds when starting a session', async () => {
    const user = userEvent.setup()
    renderApp('/log')
    await user.click(screen.getByRole('button', { name: /No session running/ }))
    const kinds = within(screen.getByRole('dialog')).getAllByRole('radio')
    expect(kinds.map((radio) => radio.parentElement?.textContent)).toEqual(['Roadmap step', 'Off the Map'])
  })
})

describe('the hours are accurate', () => {
  it('adds both groups up to the total, across hours and minutes', () => {
    const [first, second] = exampleSteps()
    saveSessions([
      entry('a', first.title, 50, first.id),
      entry('b', second.title, 25, second.id),
      entry('c', 'Piano', 30),
      entry('d', 'Piano', 15),
    ])
    renderApp('/log')
    expect(hours('Roadmap')).toMatch(/1h 15m/)
    expect(hours('Off the Map')).toMatch(/45m/)
    expect(hours('All study')).toMatch(/2h/)
  })

  it('counts whole minutes studied, rounding down', async () => {
    const [step] = exampleSteps()
    await stopAfter(30 * MINUTE + 59_000, { subject: 'Algorithms', stepId: step.id, stepTitle: step.title })
    expect(loadSessions()[0].minutes).toBe(30)
  })

  it('never counts more than the planned length', async () => {
    saveActiveSession({ subject: 'Piano', startedAt: Date.now() - 300 * MINUTE, plannedMinutes: 25 })
    renderApp('/log')
    expect(loadSessions().map((s) => s.minutes)).toEqual([25])
    expect(hours('Off the Map')).toMatch(/25m/)
  })

  it('keeps sessions over a week old out of the 7-day number, but in all time', () => {
    const [step] = exampleSteps()
    saveSessions([entry('recent', step.title, 20, step.id, 6), entry('old', step.title, 40, step.id, 7)])
    renderApp('/log')
    expect(hours('Roadmap')).toMatch(/^Roadmap20mlast 7 days · 1h all time/)
  })

  it('takes deleted time out of the right group only', async () => {
    const [step] = exampleSteps()
    saveSessions([entry('a', step.title, 30, step.id), entry('b', 'Piano', 20)])
    const user = userEvent.setup()
    renderApp('/log')
    await user.click(ownColumn().getByRole('button', { name: /Piano/ }))
    await user.click(screen.getByRole('button', { name: 'Delete 20m of Piano' }))
    await user.click(screen.getByRole('button', { name: 'Delete' }))
    expect(hours('Off the Map')).toMatch(/^Off the Map0m/)
    expect(hours('Roadmap')).toMatch(/^Roadmap30m/)
  })

  it('still has the same hours after closing and reopening the app', async () => {
    exampleSteps()
    const user = userEvent.setup()
    const first = renderApp('/log')
    await logByHand(user, 'Piano', '75')
    first.unmount()
    renderApp('/log')
    expect(hours('Off the Map')).toMatch(/1h 15m/)
  })

  it('logs a past date on that date', async () => {
    const user = userEvent.setup()
    renderApp('/log')
    const form = within(screen.getByRole('heading', { name: 'Log time you studied elsewhere' }).closest('form')!)
    await user.clear(form.getByLabelText('Date'))
    await user.type(form.getByLabelText('Date'), toDateKey(daysAgo(10)))
    await logByHand(user, 'Piano', '30')
    expect(toDateKey(new Date(loadSessions()[0].startedAt))).toBe(toDateKey(daysAgo(10)))
    expect(hours('Off the Map')).toMatch(/^Off the Map0mlast 7 days · 30m all time/)
  })
})

describe('the log shows what matters and nothing else', () => {
  it('shows totals, roadmap progress, entries, and the sky', () => {
    const steps = exampleSteps()
    saveSessions([entry('a', steps[0].title, 30, steps[0].id), entry('b', 'Piano', 20)])
    renderApp('/log')
    expect(screen.getByRole('heading', { level: 1, name: 'Study log' })).toBeTruthy()
    expect(roadmapColumn().getByText(`1 of ${steps.length} steps studied`)).toBeTruthy()
    expect(screen.getByRole('img', { name: /2 stars, one for each study session/ })).toBeTruthy()
  })

  it('no longer has the cluttered parts of the old pages', () => {
    exampleSteps()
    saveSessions([entry('a', 'Piano', 20)])
    renderApp('/log')
    for (const removed of ['Last 7 days', 'By category', 'Coming up', 'Recent sessions']) {
      expect(screen.queryByRole('heading', { name: removed })).toBeNull()
    }
    expect(screen.queryByText('Studying now')).toBeNull()
  })

  it('has one tab for study time, and no Syllabus or Progress tabs', () => {
    renderApp('/')
    const nav = within(screen.getByRole('navigation', { name: 'Main' }))
    expect(nav.getAllByRole('link').map((link) => link.textContent)).toEqual(['Home', 'Goals', 'Roadmap', 'Study log', 'Feed'])
  })

  it.each(['/progress', '/syllabus'])('sends old %s links to the Study log', (path) => {
    renderApp(path)
    expect(screen.getByRole('heading', { level: 1, name: 'Study log' })).toBeTruthy()
  })

  it('explains itself when empty, and offers a way to start', async () => {
    const user = userEvent.setup()
    renderApp('/log')
    expect(screen.getByText(/first session puts the first star/)).toBeTruthy()
    expect(roadmapColumn().getByRole('link', { name: 'Set a goal' }).getAttribute('href')).toBe('/goals')
    await user.click(within(screen.getByRole('main')).getByRole('button', { name: 'Start studying' }))
    expect(screen.getByRole('dialog', { name: 'What are you studying?' })).toBeTruthy()
  })

  it('shortens a long list until asked for all of it', async () => {
    saveSessions(Array.from({ length: 9 }, (_, i) => ({ ...entry(`s${i}`, 'Piano', 10), note: `Note ${i}` })))
    const user = userEvent.setup()
    renderApp('/log')
    await user.click(ownColumn().getByRole('button', { name: /Piano/ }))
    expect(ownColumn().queryByText('Note 8')).toBeNull()
    await user.click(ownColumn().getByRole('button', { name: 'Show all 9' }))
    expect(ownColumn().getByText('Note 8')).toBeTruthy()
    expect(hours('Off the Map')).toMatch(/1h 30m/)
  })
})

describe('finishing a session', () => {
  it('celebrates, saying exactly what was added and where', async () => {
    const [step] = exampleSteps()
    await stopAfter(30 * MINUTE, { subject: 'Algorithms', stepId: step.id, stepTitle: step.title })
    const party = within(screen.getByRole('dialog', { name: 'Session complete' }))
    expect(party.getByText('+30m')).toBeTruthy()
    expect(party.getByText('Roadmap hours')).toBeTruthy()
    expect(party.getByText(new RegExp(step.title))).toBeTruthy()
  })

  it('names Off the Map when that’s where the time went, and closes', async () => {
    const user = await stopAfter(5 * MINUTE, { subject: 'Piano' })
    const party = within(screen.getByRole('dialog', { name: 'Session complete' }))
    expect(party.getByText('Off the Map')).toBeTruthy()
    await user.click(party.getByRole('button', { name: 'Done' }))
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('doesn’t celebrate a session too short to save', async () => {
    saveActiveSession({ subject: 'Piano', plannedMinutes: 25, startedAt: Date.now() - 10_000 })
    const user = userEvent.setup()
    renderApp('/log')
    await user.click(within(screen.getByRole('timer')).getByRole('button', { name: 'Cancel (under a minute)' }))
    expect(screen.queryByRole('dialog', { name: 'Session complete' })).toBeNull()
  })

  it('offers the minigame as a reward', async () => {
    const user = await stopAfter(5 * MINUTE, { subject: 'Piano' })
    await user.click(screen.getByRole('button', { name: 'Play Comet Catch' }))
    expect(screen.getByRole('dialog', { name: 'Comet Catch' })).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'Back to studying' }))
    expect(screen.queryByRole('dialog')).toBeNull()
  })
})

describe('Pip and the hidden minigame', () => {
  it('reacts to each poke, and the fifth opens Comet Catch', async () => {
    const user = userEvent.setup()
    renderApp('/')
    const pip = screen.getByRole('button', { name: 'Pip, your study buddy' })
    expect(screen.queryByRole('dialog')).toBeNull()

    for (const reaction of [/tickles/, /supposed to be studying/, /onto something/, /show you a secret/]) {
      await user.click(pip)
      expect(screen.getByText(reaction)).toBeTruthy()
      expect(screen.queryByRole('dialog')).toBeNull()
    }
    await user.click(pip)
    const game = within(screen.getByRole('dialog', { name: 'Comet Catch' }))
    expect(game.getByRole('button', { name: 'Play' })).toBeTruthy()

    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('draws a planet on today’s step', () => {
    const [step] = exampleSteps()
    renderApp('/')
    expect(screen.getByRole('region', { name: step.title }).querySelector('.topic-planet')).toBeTruthy()
  })
})
