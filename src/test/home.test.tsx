// @vitest-environment jsdom
import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { INTRO_SEEN_KEY } from '../intro'
import { loadGoal, saveGoal } from '../library/planner'
import { createExampleRoadmap, saveRoadmap, topicSteps } from '../roadmap/model'
import { loadActiveSession, saveSessions } from '../study/sessions'
import { renderApp } from './renderApp'

// Home's own links, leaving out the small credits link in its footer.
const pageLinks = () =>
  within(screen.getByRole('main'))
    .getAllByRole('link')
    .filter((link) => !link.closest('.home-footer'))

describe('start-up screen', () => {
  it('greets a new visit, and Start opens the app', async () => {
    sessionStorage.removeItem(INTRO_SEEN_KEY)
    const user = userEvent.setup()
    renderApp('/')
    const intro = screen.getByRole('dialog', { name: 'Welcome to Dhruvast' })
    expect(within(intro).getByText('Dhruvast')).toBeTruthy()

    await user.click(within(intro).getByRole('button', { name: 'Start' }))
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Welcome to Dhruvast' })).toBeNull())
    expect(sessionStorage.getItem(INTRO_SEEN_KEY)).toBe('1')
  })

  // The owner asked for an opening of sailors finding their way by the North Star;
  // it has to be skippable from the start, not only after it plays.
  it('shows the sailing scene, and Skip intro goes straight into the app', async () => {
    sessionStorage.removeItem(INTRO_SEEN_KEY)
    const user = userEvent.setup()
    renderApp('/')
    const intro = screen.getByRole('dialog', { name: 'Welcome to Dhruvast' })
    expect(intro.querySelector('.intro-boat')).not.toBeNull()
    expect(intro.querySelector('.intro-north-star')).not.toBeNull()
    await user.click(within(intro).getByRole('button', { name: 'Skip intro' }))
    expect(screen.queryByRole('dialog', { name: 'Welcome to Dhruvast' })).toBeNull()
    expect(sessionStorage.getItem(INTRO_SEEN_KEY)).toBe('1')
    expect(screen.getByRole('heading', { level: 1, name: 'What do you want to understand next?' })).toBeTruthy()
  })

  it('doesn’t play again during the same visit', () => {
    renderApp('/')
    expect(screen.queryByRole('dialog', { name: 'Welcome to Dhruvast' })).toBeNull()
  })
})

describe('Home', () => {
  it('gives a first-time visitor one clear way to start', () => {
    renderApp('/')
    const main = within(screen.getByRole('main'))
    const start = main.getByRole('link', { name: 'Set your first goal' })
    expect(start.getAttribute('href')).toBe('/goals')
    expect(pageLinks()).toHaveLength(1)
  })

  it('shows only what’s next, without repeating the sidebar', () => {
    const roadmap = createExampleRoadmap()
    saveRoadmap(roadmap)
    renderApp('/')
    const links = pageLinks().map((link) => link.getAttribute('href'))
    // Today's step, then one small tile; no cards that duplicate the sidebar's links.
    expect(links).toHaveLength(2)
    const firstStep = topicSteps(roadmap)[0]
    expect(links[0]).toBe(`/roadmap?step=${firstStep.id}`)
    expect(links[1]).toBe('/log')
  })

  // The quiet footer link to the notices isn't a way to start, so it isn't counted above.
  it('links to the credits and notices from its footer', () => {
    renderApp('/')
    const footer = document.querySelector('.home-footer') as HTMLElement
    expect(within(footer).getByRole('link', { name: 'Credits & notices' }).getAttribute('href')).toBe('/notices')
  })

  it('opens the roadmap with the next step already selected', async () => {
    const roadmap = createExampleRoadmap()
    saveRoadmap(roadmap)
    const step = topicSteps(roadmap)[1]
    renderApp(`/roadmap?step=${step.id}`)
    const panel = within(await screen.findByRole('complementary', { name: 'Step details' }))
    expect(panel.getByRole('heading', { name: step.title })).toBeTruthy()
  })

  it('ignores a step link that no longer exists', async () => {
    saveRoadmap(createExampleRoadmap())
    renderApp('/roadmap?step=deleted-step')
    expect(await screen.findByText(/Click a step to see its resources/)).toBeTruthy()
    expect(screen.queryByRole('complementary', { name: 'Step details' })).toBeNull()
  })
})

// Classmates found Home bland; it now leads with the next topic, why it's
// worth learning, and one button to start studying it.
describe('Home: Today’s step', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  const studiedAll = (steps: { id: string }[]) =>
    steps.map((step, i) => ({
      id: `s${i}`,
      subject: 'Recursion',
      startedAt: new Date().toISOString(),
      minutes: 20,
      stepId: step.id,
    }))

  it('shows the next topic, why it matters, and what to start with', () => {
    const roadmap = createExampleRoadmap()
    saveRoadmap(roadmap)
    renderApp('/')
    const step = topicSteps(roadmap)[0]
    const card = within(screen.getByRole('region', { name: step.title }))
    expect(card.getByText(/Today’s step · 1 of/)).toBeTruthy()
    expect(card.getByText(step.description)).toBeTruthy()
    expect(card.getByText(step.resources[0].title)).toBeTruthy()
  })

  it('opens the resource and starts a session in one click', async () => {
    const open = vi.spyOn(window, 'open').mockImplementation(() => null)
    const user = userEvent.setup()
    const roadmap = createExampleRoadmap()
    saveRoadmap(roadmap)
    renderApp('/')
    const step = topicSteps(roadmap)[0]
    const card = within(screen.getByRole('region', { name: step.title }))

    await user.click(card.getByRole('button', { name: 'Start studying' }))
    expect(open).toHaveBeenCalledWith(step.resources[0].url, '_blank', 'noopener,noreferrer')
    expect(loadActiveSession()?.stepId).toBe(step.id)
    expect(screen.getByRole('timer')).toBeTruthy()
    // A second click only reopens it; the running session keeps going.
    await user.click(card.getByRole('button', { name: 'Open it' }))
    expect(open).toHaveBeenCalledTimes(2)
  })

  it('moves on to the next topic once one has been studied', () => {
    const roadmap = createExampleRoadmap()
    saveRoadmap(roadmap)
    const [first, second] = topicSteps(roadmap)
    saveSessions(studiedAll([first]))
    renderApp('/')
    expect(screen.getByRole('region', { name: second.title })).toBeTruthy()
  })

  it('sends a step with no resources to the roadmap to add one', () => {
    const roadmap = createExampleRoadmap()
    const step = topicSteps(roadmap)[0]
    step.resources = []
    saveRoadmap(roadmap)
    renderApp('/')
    const card = within(screen.getByRole('region', { name: step.title }))
    expect(card.queryByRole('button', { name: 'Start studying' })).toBeNull()
    expect(card.getByRole('link', { name: 'Open this step' }).getAttribute('href')).toBe(`/roadmap?step=${step.id}`)
  })

  it('says so when every step has been studied', () => {
    const roadmap = createExampleRoadmap()
    saveRoadmap(roadmap)
    saveSessions(studiedAll(topicSteps(roadmap)))
    renderApp('/')
    const card = within(screen.getByRole('region', { name: 'Every step studied' }))
    expect(card.getByRole('link', { name: 'Open my roadmap' }).getAttribute('href')).toBe('/roadmap')
  })

  it('points to Goals when there’s no roadmap yet', () => {
    saveSessions([{ id: 's', subject: 'Piano', startedAt: new Date().toISOString(), minutes: 20 }])
    renderApp('/')
    const card = within(screen.getByRole('region', { name: 'Set a goal' }))
    expect(card.getByRole('link', { name: 'Set a goal' }).getAttribute('href')).toBe('/goals')
  })
})

describe('Goals: narrowing by topic category', () => {
  it('builds the roadmap around chosen categories and remembers them', async () => {
    const user = userEvent.setup()
    renderApp('/goals')
    await user.click(screen.getByRole('button', { name: /Data Structures & Algorithms/ }))
    const preview = screen.getByText('Your roadmap will cover').closest('section')!

    expect(preview.textContent).not.toMatch(/Graphs and traversal/)
    await user.click(screen.getByRole('button', { name: 'Graph algorithms' }))
    expect(preview.textContent).toMatch(/Graphs and traversal/)
    expect(preview.textContent).toMatch(/Shortest paths/)
    expect(preview.textContent).toMatch(/Needed first/)

    await user.click(screen.getByRole('button', { name: 'Create this roadmap' }))
    expect(loadGoal()?.categories).toEqual(['Graph algorithms'])
  })

  it('clears chosen categories when the subject changes', async () => {
    const user = userEvent.setup()
    renderApp('/goals')
    await user.click(screen.getByRole('button', { name: /Data Structures & Algorithms/ }))
    await user.click(screen.getByRole('button', { name: 'Graph algorithms' }))
    await user.click(screen.getByRole('button', { name: /Web Development/ }))
    const pressed = screen
      .getAllByRole('button', { pressed: true })
      .map((b) => b.textContent)
      .filter((t) => t && !/Web Development|New to it|The core ideas|Just to learn it/.test(t))
    expect(pressed).toEqual([])
    expect(screen.getByRole('button', { name: 'Interactivity' })).toBeTruthy()
  })

  it('tailors an interview goal: interview steps, and interview resources first on each step', async () => {
    const user = userEvent.setup()
    renderApp('/goals')
    await user.click(screen.getByLabelText('In your own words'))
    await user.paste('I want to prepare for DSA interview')
    expect(screen.getByRole('button', { name: 'Interviews', pressed: true })).toBeTruthy()
    const preview = screen.getByText('Your roadmap will cover').closest('section')!
    expect(preview.textContent).toMatch(/How coding interviews work/)
    expect(preview.textContent).toMatch(/Timed practice and mock interviews/)

    await user.click(screen.getByRole('button', { name: 'Create this roadmap' }))
    expect(loadGoal()?.purpose).toBe('interview')
    fireEvent.click(await screen.findByText('Hash tables', { selector: '.roadmap-node-title' }))
    const panel = within(screen.getByRole('complementary', { name: 'Step details' }))
    const links = panel.getAllByRole('link').map((a) => a.textContent)
    expect(links[0]).toBe('Hash tables in interviews — Tech Interview Handbook')
    expect(panel.getByText('For interview prep')).toBeTruthy()
    expect(panel.getByText('Related')).toBeTruthy()
  })

  // Regression: a saved interview goal kept "Interviews" selected even after
  // the student typed a competition goal.
  it('follows new wording after a saved goal, unless the purpose was picked by hand', async () => {
    saveGoal({ statement: 'I want to prepare for DSA interview', subjectId: 'dsa', startLevel: 1, targetLevel: 2, purpose: 'interview' })
    const user = userEvent.setup()
    renderApp('/goals')
    const box = screen.getByLabelText('In your own words')
    await user.clear(box)
    await user.click(box)
    await user.paste('prepare for the USACO competition')
    expect(screen.getByRole('button', { name: 'Competitions', pressed: true })).toBeTruthy()

    await user.click(screen.getByRole('button', { name: 'An exam or class' }))
    await user.clear(box)
    await user.click(box)
    await user.paste('I want to prepare for DSA interview')
    expect(screen.getByRole('button', { name: 'An exam or class', pressed: true })).toBeTruthy()
  })

  it('lets the student turn the purpose off', async () => {
    const user = userEvent.setup()
    renderApp('/goals')
    await user.click(screen.getByLabelText('In your own words'))
    await user.paste('I want to prepare for DSA interview')
    await user.click(screen.getByRole('button', { name: 'Just to learn it' }))
    const preview = screen.getByText('Your roadmap will cover').closest('section')!
    expect(preview.textContent).not.toMatch(/How coding interviews work/)
    await user.click(screen.getByRole('button', { name: 'Create this roadmap' }))
    expect(loadGoal()?.purpose).toBeUndefined()
  })

  it('keeps the experience and level questions', () => {
    saveGoal({ statement: '', subjectId: 'dsa', startLevel: 2, targetLevel: 3 })
    renderApp('/goals')
    expect(screen.getByText('Your experience with this subject')).toBeTruthy()
    expect(screen.getByText('How advanced do you want to go?')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'I know the basics', pressed: true })).toBeTruthy()
  })
})
