// @vitest-environment jsdom
import { fireEvent, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { loadProfile, profileStats, saveProfile, universityLinks, weekLabel } from '../profile/profile'
import { createExampleRoadmap, saveRoadmap, topicSteps } from '../roadmap/model'
import { saveSessions } from '../study/sessions'
import { renderApp } from './renderApp'

const daysAgo = (days: number) => {
  const date = new Date()
  date.setDate(date.getDate() - days)
  return date.toISOString()
}

describe('Profile', () => {
  it('saves a name and a university picked from the list, and the corner shows the name', async () => {
    const user = userEvent.setup()
    renderApp('/')
    await user.click(screen.getByRole('button', { name: 'Your profile' }))
    const dialog = within(screen.getByRole('dialog'))
    await user.type(dialog.getByLabelText('Name'), '  Taylor ')
    await user.selectOptions(dialog.getByLabelText('University'), 'University of Illinois Urbana-Champaign')
    expect(dialog.getByText(/Roadmap steps will show the courses here/)).toBeTruthy()
    await user.click(dialog.getByRole('button', { name: 'Save' }))

    expect(dialog.getByText('Saved')).toBeTruthy()
    expect(loadProfile()).toEqual({ name: 'Taylor', university: 'University of Illinois Urbana-Champaign', universityId: 'uiuc' })
    expect(screen.getByRole('button', { name: 'Your profile: Taylor' })).toBeTruthy()
  })

  it('takes a university that isn’t on the list, and recognizes UIUC when it’s typed', async () => {
    const user = userEvent.setup()
    renderApp('/')
    await user.click(screen.getByRole('button', { name: 'Your profile' }))
    const dialog = within(screen.getByRole('dialog'))
    await user.selectOptions(dialog.getByLabelText('University'), 'Another university…')
    await user.type(dialog.getByLabelText('Your university’s name'), 'Purdue University')
    await user.click(dialog.getByRole('button', { name: 'Save' }))
    expect(loadProfile()).toEqual({ name: '', university: 'Purdue University' })

    await user.clear(dialog.getByLabelText('Your university’s name'))
    await user.type(dialog.getByLabelText('Your university’s name'), 'UIUC')
    await user.click(dialog.getByRole('button', { name: 'Save' }))
    expect(loadProfile().universityId).toBe('uiuc')
    expect((dialog.getByLabelText('University') as HTMLSelectElement).value).toBe('uiuc')
  })

  // A cold-user test saved an empty name: it said "Saved" and quietly went
  // back to "Not set" (2026-11-30).
  it('asks for the name when “Another university” is left empty', async () => {
    const user = userEvent.setup()
    renderApp('/')
    await user.click(screen.getByRole('button', { name: 'Your profile' }))
    const dialog = within(screen.getByRole('dialog'))
    await user.selectOptions(dialog.getByLabelText('University'), 'Another university…')
    await user.click(dialog.getByRole('button', { name: 'Save' }))
    expect(dialog.getByRole('alert').textContent).toMatch(/Type your university’s name/)
    expect(dialog.queryByText('Saved')).toBeNull()
    expect(loadProfile().university).toBe('')

    await user.type(dialog.getByLabelText('Your university’s name'), 'Purdue University')
    expect(dialog.queryByRole('alert')).toBeNull()
    await user.click(dialog.getByRole('button', { name: 'Save' }))
    expect(loadProfile().university).toBe('Purdue University')
  })

  it('says so before any study time is logged', async () => {
    const user = userEvent.setup()
    renderApp('/')
    await user.click(screen.getByRole('button', { name: 'Your profile' }))
    expect(screen.getByText(/No study time yet/)).toBeTruthy()
  })

  it('shows totals and study time over the last weeks', async () => {
    saveSessions([
      { id: 'a', subject: 'Recursion', startedAt: daysAgo(0), minutes: 30 },
      { id: 'b', subject: 'Recursion', startedAt: daysAgo(14), minutes: 90 },
    ])
    const user = userEvent.setup()
    renderApp('/')
    await user.click(screen.getByRole('button', { name: 'Your profile' }))
    const dialog = within(screen.getByRole('dialog'))
    expect(dialog.getByText('2h')).toBeTruthy()
    expect(dialog.getByText(/Studying since/)).toBeTruthy()
    expect(dialog.getByRole('listitem', { name: 'This week: 30m' })).toBeTruthy()
    // The owner found "−1w" labels confusing: each bar is labeled with its date.
    expect(dialog.queryByText(/−\dw/)).toBeNull()
    expect(dialog.getByText('Each bar is one week, labeled by the Monday it starts.')).toBeTruthy()
  })
})

describe('Profile on the roadmap', () => {
  it('shows the real UIUC courses that teach a step', async () => {
    saveProfile({ name: 'Taylor', university: '', universityId: 'uiuc' })
    const roadmap = createExampleRoadmap()
    saveRoadmap(roadmap)
    renderApp('/roadmap')
    // The example roadmap's first step, "What recursion is", is about recursion.
    fireEvent.click(await screen.findByText(topicSteps(roadmap)[0].title, { selector: '.roadmap-node-title' }))
    const section = within(screen.getByRole('region', { name: 'At University of Illinois Urbana-Champaign' }))
    expect(section.getByText('CS 173')).toBeTruthy()
    const explorer = section.getAllByRole('link', { name: 'Terms and instructors' })[0]
    expect(explorer.getAttribute('href')).toBe('https://courses.illinois.edu/schedule/terms/CS/173')
    expect(section.getAllByRole('link', { name: 'Course website' })[0].getAttribute('href')).toBe('https://courses.grainger.illinois.edu/cs173/')
    expect(section.queryByText(/google/i)).toBeNull()
  })

  it('offers web searches for a university Dhruvast doesn’t know', async () => {
    saveProfile({ name: 'Taylor', university: 'Purdue University' })
    const roadmap = createExampleRoadmap()
    saveRoadmap(roadmap)
    const step = topicSteps(roadmap)[0]
    renderApp('/roadmap')
    fireEvent.click(await screen.findByText(step.title, { selector: '.roadmap-node-title' }))
    const section = within(screen.getByRole('region', { name: 'At Purdue University' }))
    const link = section.getByRole('link', { name: `Courses and professors for “${step.title}”` })
    expect(link.getAttribute('href')).toMatch(/^https:\/\/www\.google\.com\/search\?q=/)
    expect(section.getAllByRole('link')).toHaveLength(2)
  })

  // A cold-user test changed the university while a step was open, and the
  // step kept showing the old one (2026-11-30).
  it('updates an open step when the university changes', async () => {
    saveProfile({ name: 'Taylor', university: '', universityId: 'uiuc' })
    const roadmap = createExampleRoadmap()
    saveRoadmap(roadmap)
    const user = userEvent.setup()
    renderApp('/roadmap')
    fireEvent.click(await screen.findByText(topicSteps(roadmap)[0].title, { selector: '.roadmap-node-title' }))
    expect(screen.getByRole('region', { name: 'At University of Illinois Urbana-Champaign' })).toBeTruthy()

    await user.click(screen.getByRole('button', { name: 'Your profile: Taylor' }))
    const dialog = within(screen.getByRole('dialog'))
    await user.selectOptions(dialog.getByLabelText('University'), 'Another university…')
    await user.type(dialog.getByLabelText('Your university’s name'), 'Purdue University')
    await user.click(dialog.getByRole('button', { name: 'Save' }))

    expect(screen.getByRole('region', { name: 'At Purdue University', hidden: true })).toBeTruthy()
    expect(screen.queryByRole('region', { name: 'At University of Illinois Urbana-Champaign', hidden: true })).toBeNull()
  })

  it('points to the profile when no university is set', async () => {
    const roadmap = createExampleRoadmap()
    saveRoadmap(roadmap)
    renderApp('/roadmap')
    fireEvent.click(await screen.findByText(topicSteps(roadmap)[0].title, { selector: '.roadmap-node-title' }))
    expect(screen.getByText(/to find this topic’s courses and professors there/)).toBeTruthy()
  })
})

describe('profileStats', () => {
  it('puts each session in the week it happened, oldest week first', () => {
    const now = new Date(2026, 10, 18) // a Wednesday
    const stats = profileStats(
      [
        { id: 'a', subject: 'x', startedAt: new Date(2026, 10, 16, 9).toISOString(), minutes: 20 },
        { id: 'b', subject: 'x', startedAt: new Date(2026, 10, 15, 9).toISOString(), minutes: 40 },
      ],
      now,
    )
    expect(stats.weeks).toHaveLength(6)
    expect(stats.weeks[5]).toEqual({ startKey: '2026-11-16', minutes: 20 })
    expect(stats.weeks[4]).toEqual({ startKey: '2026-11-09', minutes: 40 })
    expect(stats.firstDayKey).toBe('2026-11-15')
    expect(weekLabel('2026-11-16')).toMatch(/Nov\s16/)
  })

  it('makes no university links without a university', () => {
    expect(universityLinks('  ', 'Recursion')).toEqual([])
    expect(universityLinks('UIUC', 'Recursion')).toHaveLength(2)
  })
})
