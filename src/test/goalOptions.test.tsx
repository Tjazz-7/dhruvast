// @vitest-environment jsdom
// The owner asked for every subject to be tried through the Goals page with a
// goal and a different mix of options, checking the roadmap that comes out is
// built from exactly what was typed and chosen. One goal per subject.
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { LEVELS, loadGoal, planRoadmap, type GoalInput } from '../library/planner'
import { PURPOSES, type PurposeId } from '../library/purposes'
import type { Level } from '../library/subjects'
import { createExampleRoadmap, loadRoadmap, saveRoadmap } from '../roadmap/model'
import { renderApp } from './renderApp'

type Case = {
  subjectId: string
  goal: string
  start: Level
  target: Level
  categories?: string[]
  purpose?: PurposeId
}

const CASES: Case[] = [
  { subjectId: 'dsa', goal: 'I want to understand hash tables', start: 2, target: 3, purpose: 'interview' },
  { subjectId: 'web', goal: 'Learn React', start: 1, target: 2, purpose: 'build' },
  { subjectId: 'ml', goal: 'Learn machine learning', start: 1, target: 1, categories: ['Neural networks'], purpose: 'research' },
  { subjectId: 'python', goal: 'Learn Python', start: 1, target: 3, categories: ['Larger programs'] },
  { subjectId: 'databases', goal: 'Learn SQL joins', start: 2, target: 2 },
  { subjectId: 'systems', goal: 'Learn operating systems', start: 3, target: 3 },
  { subjectId: 'networks-security', goal: 'Get into cybersecurity', start: 1, target: 2, categories: ['Security'] },
  { subjectId: 'swe', goal: 'Learn git', start: 1, target: 1 },
]

const levelButton = (index: number, level: Level) =>
  screen.getAllByRole('button', { name: index === 0 ? LEVELS[level - 1].now : LEVELS[level - 1].target })[0]

describe('the Goals page builds exactly what was typed and chosen', () => {
  it.each(CASES)('$goal ($subjectId)', async ({ subjectId, goal, start, target, categories, purpose }) => {
    const user = userEvent.setup()
    renderApp('/goals')
    const box = screen.getByLabelText('In your own words')
    await user.click(box)
    await user.paste(goal)

    await user.click(levelButton(0, start))
    await user.click(levelButton(1, target))
    for (const category of categories ?? []) await user.click(screen.getByRole('button', { name: category }))
    if (purpose) await user.click(screen.getByRole('button', { name: PURPOSES.find((p) => p.id === purpose)!.choice }))

    await user.click(screen.getByRole('button', { name: 'Create this roadmap' }))
    expect(await screen.findByRole('heading', { level: 1, name: goal })).toBeTruthy()

    const expected: GoalInput = {
      statement: goal,
      subjectId,
      startLevel: start,
      targetLevel: Math.max(start, target) as Level,
      ...(categories ? { categories } : {}),
      ...(purpose ? { purpose } : {}),
    }
    expect(loadGoal()).toMatchObject(expected)
    const titles = (steps: { title: string }[]) => steps.map((s) => s.title)
    expect(titles(loadRoadmap()!.steps)).toEqual(titles(planRoadmap(expected).steps))
    // Each step carries the resources the planner gives it, links included.
    const links = (steps: { resources: { url: string }[] }[]) => steps.map((s) => s.resources.map((r) => r.url).join(' '))
    expect(links(loadRoadmap()!.steps)).toEqual(links(planRoadmap(expected).steps))
  })
})

// Regressions from the cold-user run (2026-11-15).
describe('what the Goals page says about the choices', () => {
  it('says when a picked area is below where the student is starting', async () => {
    const user = userEvent.setup()
    renderApp('/goals')
    await user.click(screen.getByLabelText('In your own words'))
    await user.paste('Learn machine learning')
    await user.click(screen.getByRole('button', { name: 'Training models' }))
    expect(screen.queryByText(/below where you’re starting/)).toBeNull()
    await user.click(levelButton(0, 3))
    expect(screen.getByText(/“Training models” is below where you’re starting/)).toBeTruthy()
  })

  it('points to the Study log, not a Progress page, before replacing a roadmap', async () => {
    saveRoadmap(createExampleRoadmap())
    const user = userEvent.setup()
    renderApp('/goals')
    await user.click(screen.getByLabelText('In your own words'))
    await user.paste('Learn React')
    await user.click(screen.getByRole('button', { name: 'Create this roadmap' }))
    expect(screen.getByRole('group', { name: 'Confirm' }).textContent).toMatch(/stays in your Study log/)
  })
})
