import { describe, expect, it } from 'vitest'
import { revealRect, topFrame, VIEW_MARGIN } from './viewport'

// A 1000×600 canvas, scrolled down so the roadmap's y = 1000 is at the top.
const PANE = { width: 1000, height: 600 }
const scrolled = { x: 0, y: -1000, zoom: 1 }
const step = (y: number, x = 400) => ({ x, y, width: 200, height: 80 })

describe('topFrame', () => {
  it('starts at the top, centered, never below a readable zoom', () => {
    const view = topFrame({ x: 0, y: 0, width: 3000, height: 5000 }, 1000, 0.75)
    expect(view.zoom).toBe(0.75)
    expect(view.y).toBe(VIEW_MARGIN)
    expect(view.x).toBe((1000 - 3000 * 0.75) / 2)
  })

  it('doesn’t zoom in past full size on a small roadmap', () => {
    expect(topFrame({ x: 0, y: 0, width: 200, height: 300 }, 1000, 0.75).zoom).toBe(1)
  })
})

// Regression: adding a step lower down the roadmap jumped the view back to
// the top. Now the view only moves if the step is off screen, and only as far
// as it needs to.
describe('revealRect', () => {
  it('leaves the view alone when the step is already on screen', () => {
    expect(revealRect(scrolled, step(1200), PANE.width, PANE.height)).toEqual(scrolled)
  })

  it('scrolls down just enough for a step below the screen', () => {
    const view = revealRect(scrolled, step(1700), PANE.width, PANE.height)
    expect(view.zoom).toBe(1)
    // The step's bottom (1780) now sits one margin above the canvas's bottom.
    expect(1780 + view.y).toBe(PANE.height - VIEW_MARGIN)
    expect(view.x).toBe(0)
  })

  it('scrolls up just enough for a step above the screen', () => {
    const view = revealRect(scrolled, step(900), PANE.width, PANE.height)
    expect(900 + view.y).toBe(VIEW_MARGIN)
  })

  it('never jumps to the top of the roadmap', () => {
    const view = revealRect(scrolled, step(1700), PANE.width, PANE.height)
    expect(view.y).toBeLessThan(-1000)
  })

  it('brings a step off to the side into view, keeping the zoom', () => {
    const view = revealRect({ x: 0, y: -1000, zoom: 0.75 }, step(1200, 1600), PANE.width, PANE.height)
    expect(view.zoom).toBe(0.75)
    expect((1600 + 200) * 0.75 + view.x).toBe(PANE.width - VIEW_MARGIN)
  })

  it('lines a step taller than the canvas up with the top', () => {
    const tall = { x: 400, y: 1700, width: 200, height: 900 }
    expect(1700 + revealRect(scrolled, tall, PANE.width, PANE.height).y).toBe(VIEW_MARGIN)
  })
})
