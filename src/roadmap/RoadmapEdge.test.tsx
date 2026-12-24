// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ComponentProps, ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import RoadmapEdge from './RoadmapEdge'

// The canvas only draws arrows once it has measured every step, which the
// test browser can't do, so the arrow is rendered on its own here, with
// stand-ins for React Flow's drawing parts.
vi.mock('@xyflow/react', () => ({
  BaseEdge: () => null,
  EdgeLabelRenderer: ({ children }: { children: ReactNode }) => children,
  getSmoothStepPath: () => ['M 0 0', 0, 0],
}))

function renderArrow(label = '', editing = true) {
  const onInsert = vi.fn()
  const props = {
    id: 'link-1',
    sourceX: 0,
    sourceY: 0,
    targetX: 0,
    targetY: 200,
    data: { label, isLoop: false, onInsert, editing },
  } as unknown as ComponentProps<typeof RoadmapEdge>
  render(<RoadmapEdge {...props} />)
  return { onInsert, user: userEvent.setup() }
}

describe('the “+” on an arrow', () => {
  it('offers a step or a decision, and adds the one chosen', async () => {
    const { onInsert, user } = renderArrow()
    const plus = screen.getByRole('button', { name: 'Add here' })
    expect(plus.getAttribute('aria-expanded')).toBe('false')

    await user.click(plus)
    const choice = within(screen.getByRole('group', { name: 'Add here' }))
    await user.click(choice.getByRole('button', { name: 'Decision' }))
    expect(onInsert).toHaveBeenCalledWith('link-1', 'decision')
    expect(screen.queryByRole('group', { name: 'Add here' })).toBeNull()

    await user.click(plus)
    await user.click(screen.getByRole('button', { name: 'Step' }))
    expect(onInsert).toHaveBeenLastCalledWith('link-1', 'step')
  })

  it('closes without adding on a second click or Escape', async () => {
    const { onInsert, user } = renderArrow()
    const plus = screen.getByRole('button', { name: 'Add here' })
    await user.click(plus)
    await user.click(plus)
    expect(screen.queryByRole('group', { name: 'Add here' })).toBeNull()
    await user.click(plus)
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('group', { name: 'Add here' })).toBeNull()
    expect(onInsert).not.toHaveBeenCalled()
  })

  // The roadmap opens in View mode, where the map is only the path (a real
  // user found every "+" at once overwhelming, 2026-11-29).
  it('is hidden in View mode, while a branch keeps its label', () => {
    renderArrow('Not yet', false)
    expect(screen.getByText('Not yet')).toBeTruthy()
    expect(screen.queryByRole('button', { name: /^Add here/ })).toBeNull()
  })

  it('names the branch it adds to', () => {
    renderArrow('Not yet')
    expect(screen.getByText('Not yet')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Add here on the “Not yet” branch' })).toBeTruthy()
  })
})
