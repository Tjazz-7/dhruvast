// @vitest-environment jsdom
// Regression (cold-user test, 2026-11-29): once a run started, Comet Catch had
// no way out. Pressing Play removed the Play button and the keyboard focus
// with it, so Escape went nowhere, and "Back to studying" only shows between
// runs.
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import CometGame from './CometGame'

function startRun() {
  const onClose = vi.fn()
  render(<CometGame onClose={onClose} />)
  fireEvent.click(screen.getByRole('button', { name: 'Play' }))
  expect(screen.queryByRole('button', { name: 'Back to studying' })).toBeNull()
  return onClose
}

describe('leaving Comet Catch during a run', () => {
  it('closes on Escape', () => {
    const onClose = startRun()
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(onClose).toHaveBeenCalled()
  })

  it('has a close button the whole time', () => {
    const onClose = startRun()
    fireEvent.click(screen.getByRole('button', { name: 'Close Comet Catch' }))
    expect(onClose).toHaveBeenCalled()
  })
})
