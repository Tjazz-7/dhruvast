// @vitest-environment jsdom
// The owner found that "I want to learn about compilers" picked no subject, and
// wanted the roadmap to answer the specific part of a goal too, like "for
// medical imaging" (2026-11-29). His check: compilers opens Computer Systems
// with a Compilers step, and "learn ML for medical imaging" ends with a step
// for medical imaging.
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { goalSearches, goalSpecifics, libraryMatches } from '../library/goalSpecifics'
import { findSubject, planRoadmap, suggestSubject } from '../library/planner'
import { loadRoadmap } from '../roadmap/model'
import { renderApp } from './renderApp'

const subject = (id: string) => findSubject(id)!
const roadmapFor = (statement: string) =>
  planRoadmap({ statement, subjectId: suggestSubject(statement)!, startLevel: 1, targetLevel: 2 })
const titles = (statement: string) => roadmapFor(statement).steps.map((step) => step.title)

describe('a goal’s specific words', () => {
  it('finds what a goal asks beyond its subject', () => {
    expect(goalSpecifics('learn ML for medical imaging', subject('ml'))).toBe('medical imaging')
    expect(goalSpecifics('learn algorithms for chess engines', subject('dsa'))).toBe('chess engines')
    expect(goalSpecifics('learn databases for a stock trading app', subject('databases'))).toBe('stock trading')
  })

  it('finds nothing when the subject covers the whole goal', () => {
    for (const [goal, id] of [
      ['I want to learn about compilers', 'systems'],
      ['I want to get better at recursion and trees for CS 225', 'dsa'],
      ['I want to ace my SQL interview', 'databases'],
      ['Become a front end developer', 'web'],
      ['Understand big-o notation', 'dsa'],
      ['Learn bash scripting', 'swe'],
      // How beginners describe themselves (a cold-user test got “scratch total”, 2026-11-30)
      ['I want to build a neural network from scratch as a total beginner', 'ml'],
      ['Learn Python as a complete beginner with no prior experience', 'python'],
    ]) {
      expect(goalSpecifics(goal, subject(id)), goal).toBeNull()
    }
  })

  it('finds library topics in other subjects that the words name', () => {
    const matches = libraryMatches('sql', new Set())
    expect(matches.length).toBeGreaterThan(0)
    expect(matches.every((m) => m.topic.id.startsWith('db-'))).toBe(true)
  })

  it('labels searches as searches, over HTTPS, with the subject for context', () => {
    const searches = goalSearches('medical imaging', subject('ml'))
    expect(searches).toHaveLength(3)
    for (const search of searches) {
      expect(search.title).toMatch(/^Search /)
      expect(search.url).toMatch(/^https:\/\//)
      expect(search.title).toContain('medical imaging machine learning')
    }
  })
})

describe('the roadmap', () => {
  it('builds Computer Systems with a Compilers step for “I want to learn about compilers”', () => {
    expect(suggestSubject('I want to learn about compilers')).toBe('systems')
    const roadmap = roadmapFor('I want to learn about compilers')
    const compilers = roadmap.steps.find((step) => step.title === 'Compilers and interpreters')!
    expect(compilers.focus).toBe(true)
    expect(compilers.resources.length).toBeGreaterThanOrEqual(4)
    expect(roadmap.steps.some((step) => step.title.startsWith('For your goal'))).toBe(false)
  })

  it('ends “learn ML for medical imaging” with a step for medical imaging, just before the goal', () => {
    const steps = titles('learn ML for medical imaging')
    expect(steps.at(-2)).toBe('For your goal: medical imaging')
    expect(steps.at(-1)).toBe('learn ML for medical imaging')
    const step = roadmapFor('learn ML for medical imaging').steps.at(-2)!
    expect(step.focus).toBe(true)
    expect(step.resources.map((r) => r.title)).toContain('Search MIT OpenCourseWare for “medical imaging machine learning”')
  })
})

describe('the Goals page', () => {
  it('previews the step for the goal, and the roadmap has it', async () => {
    const user = userEvent.setup()
    renderApp('/goals')
    const box = screen.getByLabelText('In your own words')
    await user.click(box)
    await user.paste('learn ML for medical imaging')
    expect(screen.getByRole('heading', { name: 'Then, for your goal' })).toBeTruthy()
    expect(screen.getByText(/For your goal: medical imaging/)).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'Create this roadmap' }))
    expect(loadRoadmap()!.steps.some((step) => step.title === 'For your goal: medical imaging')).toBe(true)
  })
})
