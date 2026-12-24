// @vitest-environment jsdom
// A real user found the roadmap overwhelming at first: every editing tool
// showed at once (2026-11-29). It now opens in View, for studying, and a
// View / Edit switch brings the editing tools back. The owner's check: in View,
// no "+" on arrows, and a step shows Start studying, its resource types,
// Related, and the university, with no add form, × or Delete; in Edit those
// appear and adding a resource works. Nothing is removed, only hidden.
// (The "+" on arrows is tested in RoadmapEdge.test.tsx: the test browser
// can't measure steps, so the map never draws its arrows here.)
import { fireEvent, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { planRoadmap } from '../library/planner'
import { saveProfile } from '../profile/profile'
import { createRoadmap, loadRoadmap, saveRoadmap } from '../roadmap/model'
import { renderApp } from './renderApp'

const clickStep = async (title: string) =>
  fireEvent.click(await screen.findByText(title, { selector: '.roadmap-node-title' }))
const modeButton = (name: 'View' | 'Edit') =>
  within(screen.getByRole('group', { name: 'Roadmap mode' })).getByRole('button', { name })
const panel = () => within(screen.getByRole('complementary', { name: 'Step details' }))

// A planned roadmap whose second step has general and related resources.
function savePlannedRoadmap() {
  saveProfile({ name: 'Taylor', university: '', universityId: 'uiuc' })
  const roadmap = planRoadmap({ statement: 'Understand recursion', subjectId: 'dsa', startLevel: 1, targetLevel: 1 })
  saveRoadmap(roadmap)
  return roadmap
}

describe('the roadmap in View mode', () => {
  it('opens in View', async () => {
    savePlannedRoadmap()
    renderApp('/roadmap')
    await screen.findAllByText('Recursion', { selector: '.roadmap-node-title' })
    expect(modeButton('View').getAttribute('aria-pressed')).toBe('true')
    expect(modeButton('Edit').getAttribute('aria-pressed')).toBe('false')
  })

  it('shows a step for studying: every resource type, Related, and the university, but no editing tools', async () => {
    savePlannedRoadmap()
    renderApp('/roadmap')
    await clickStep('Recursion')
    const step = panel()
    expect(step.getByRole('heading', { name: 'Recursion' })).toBeTruthy()
    expect(step.getByRole('button', { name: 'Start studying' })).toBeTruthy()
    expect(step.getByRole('group', { name: 'Learn your way' })).toBeTruthy()
    expect(step.getAllByRole('button', { name: 'Open & study' }).length).toBeGreaterThan(1)
    expect(step.getByText('Related')).toBeTruthy()
    expect(step.getByRole('region', { name: 'At University of Illinois Urbana-Champaign' })).toBeTruthy()
    expect(step.getByText('Why it matters')).toBeTruthy()

    expect(step.queryByLabelText('Name')).toBeNull()
    expect(step.queryByRole('button', { name: 'Add resource' })).toBeNull()
    expect(step.queryAllByRole('button', { name: /^Remove / })).toHaveLength(0)
    expect(step.queryByRole('button', { name: 'Delete step' })).toBeNull()
  })

  // Regression (cold-user test, 2026-11-29): the card said "5 resources" over
  // a list of 3, because it also counted the Related ones under "Go further".
  it('counts on the step’s card only the resources listed as its own', async () => {
    const roadmap = savePlannedRoadmap()
    const step = roadmap.steps.find((s) => s.title === 'Recursion')!
    const own = step.resources.filter((r) => r.section !== 'related').length
    expect(own).toBeLessThan(step.resources.length)
    renderApp('/roadmap')
    const card = (await screen.findByText('Recursion', { selector: '.roadmap-node-title' })).closest('.roadmap-node')!
    expect(card.textContent).toContain(`${own} resources`)
  })

  it('lists a checkpoint’s branches without the controls to change them', async () => {
    const roadmap = savePlannedRoadmap()
    const checkpoint = roadmap.steps.find((s) => s.kind === 'decision')!
    renderApp('/roadmap')
    await clickStep(checkpoint.title)
    expect(panel().getByText('Yes')).toBeTruthy()
    expect(panel().queryByLabelText('Leads to')).toBeNull()
  })
})

describe('a step in View, made compact (the owner found the cards clunky, 2026-11-29)', () => {
  it('folds Related and the university under “Go further”, one tap away', async () => {
    savePlannedRoadmap()
    renderApp('/roadmap')
    await clickStep('Recursion')
    const further = panel().getByText(/^Go further/).closest('details')!
    expect(further.open).toBe(false)
    expect(within(further).getByText('Related')).toBeTruthy()
    fireEvent.click(within(further).getByText(/^Go further/))
    expect(further.open).toBe(true)
  })

  it('shows three lines of a long “why it matters”, and the rest on “More”', async () => {
    const roadmap = savePlannedRoadmap()
    const step = roadmap.steps.find((s) => s.title === 'Recursion')!
    step.description = 'A long reason. '.repeat(20).trim()
    saveRoadmap(roadmap)
    const user = userEvent.setup()
    renderApp('/roadmap')
    await clickStep('Recursion')
    const more = panel().getByRole('button', { name: 'More' })
    expect(panel().getByText(step.description).className).toMatch(/is-clamped/)
    await user.click(more)
    expect(panel().getByText(step.description).className).not.toMatch(/is-clamped/)
    expect(panel().getByRole('button', { name: 'Less' })).toBeTruthy()
  })
})

describe('switching to Edit', () => {
  it('brings back the add form, ×, and Delete, and adding a resource works', async () => {
    savePlannedRoadmap()
    const user = userEvent.setup()
    renderApp('/roadmap')
    await clickStep('Recursion')
    await user.click(modeButton('Edit'))

    const step = panel()
    expect(step.getByLabelText('Name')).toBeTruthy()
    expect(step.getAllByRole('button', { name: /^Remove / }).length).toBeGreaterThan(0)
    expect(step.getByRole('button', { name: 'Delete step' })).toBeTruthy()

    await user.type(step.getByLabelText('Resource name'), 'My recursion notes')
    await user.type(step.getByLabelText('Resource link'), 'https://example.com/notes')
    await user.click(step.getByRole('button', { name: 'Add resource' }))
    const saved = loadRoadmap()!.steps.find((s) => s.title === 'Recursion')!
    expect(saved.resources.map((r) => r.title)).toContain('My recursion notes')
  })

  it('can be reached from a step, with “Edit this step”', async () => {
    savePlannedRoadmap()
    const user = userEvent.setup()
    renderApp('/roadmap')
    await clickStep('Recursion')
    await user.click(panel().getByRole('button', { name: 'Edit this step' }))
    expect(modeButton('Edit').getAttribute('aria-pressed')).toBe('true')
    expect(panel().getByRole('button', { name: 'Add resource' })).toBeTruthy()
  })

  it('is where a roadmap the student builds themselves opens', async () => {
    saveRoadmap(createRoadmap('Build my own path'))
    renderApp('/roadmap')
    await screen.findAllByText('First step', { selector: '.roadmap-node-title' })
    expect(modeButton('Edit').getAttribute('aria-pressed')).toBe('true')
  })
})
