// @vitest-environment jsdom
// The owner found that having several ways to start studying was confusing, so
// every "start" goes through one dialog, with two kinds of study to choose from.
import { fireEvent, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { createExampleRoadmap, saveRoadmap, topicSteps } from '../roadmap/model'
import { loadActiveSession, saveSessions, type StudySession } from '../study/sessions'
import { renderApp } from './renderApp'

const openFromSidebar = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.click(screen.getByRole('button', { name: /No session running/ }))
  return within(screen.getByRole('dialog', { name: 'What are you studying?' }))
}

const session = (subject: string, minutes: number, stepId?: string): StudySession => ({
  id: `${subject}-${minutes}`,
  subject,
  minutes,
  startedAt: new Date().toISOString(),
  stepId,
})

describe('the start dialog', () => {
  it('starts on the next unstudied roadmap step, and credits that step', async () => {
    const user = userEvent.setup()
    const roadmap = createExampleRoadmap()
    saveRoadmap(roadmap)
    const [first, second] = topicSteps(roadmap)
    saveSessions([session('Recursion', 20, first.id)])
    renderApp('/')

    const dialog = await openFromSidebar(user)
    expect((dialog.getByRole('radio', { name: 'Roadmap step' }) as HTMLInputElement).checked).toBe(true)
    expect((dialog.getByLabelText('Step') as HTMLSelectElement).value).toBe(second.id)

    await user.selectOptions(dialog.getByLabelText('Length'), '45')
    await user.click(dialog.getByRole('button', { name: 'Start' }))
    expect(loadActiveSession()).toMatchObject({ stepId: second.id, plannedMinutes: 45 })
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('fills in the step it was opened from on the roadmap', async () => {
    const user = userEvent.setup()
    saveRoadmap(createExampleRoadmap())
    renderApp('/roadmap')
    fireEvent.click(await screen.findByText('The call stack', { selector: '.roadmap-node-title' }))
    const panel = within(screen.getByRole('complementary', { name: 'Step details' }))
    await user.click(panel.getByRole('button', { name: 'Start studying' }))

    const dialog = within(screen.getByRole('dialog'))
    const step = dialog.getByLabelText('Step') as HTMLSelectElement
    expect(step.selectedOptions[0].textContent).toBe('The call stack')
  })

  it('starts a session in a new folder, without tying it to a step', async () => {
    const user = userEvent.setup()
    saveRoadmap(createExampleRoadmap())
    renderApp('/')
    const dialog = await openFromSidebar(user)
    await user.click(dialog.getByRole('radio', { name: 'Off the Map' }))
    await user.type(dialog.getByLabelText('New folder name'), 'Linear algebra')
    await user.click(dialog.getByRole('button', { name: 'Start' }))
    expect(loadActiveSession()).toMatchObject({ subject: 'Linear algebra' })
    expect(loadActiveSession()?.stepId).toBeUndefined()
  })

  it('points to Goals when there’s no roadmap', async () => {
    const user = userEvent.setup()
    renderApp('/')
    const dialog = await openFromSidebar(user)

    await user.click(dialog.getByRole('radio', { name: 'Roadmap step' }))
    expect(dialog.getByRole('link', { name: 'Set a goal' }).getAttribute('href')).toBe('/goals')
    expect((dialog.getByRole('button', { name: 'Start' }) as HTMLButtonElement).disabled).toBe(true)
  })

  it('closes on Escape or Cancel without starting anything', async () => {
    const user = userEvent.setup()
    renderApp('/')
    await openFromSidebar(user)
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).toBeNull()

    const dialog = await openFromSidebar(user)
    await user.click(dialog.getByRole('button', { name: 'Cancel' }))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(loadActiveSession()).toBeNull()
  })
})
