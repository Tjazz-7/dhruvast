import { cleanup, configure } from '@testing-library/react'
import { afterEach, beforeEach } from 'vitest'
import { INTRO_SEEN_KEY } from '../intro'

// The Roadmap page loads on demand, which takes longer than the default one
// second when the computer is busy, and made tests fail at random.
configure({ asyncUtilTimeout: 20_000 })

// jsdom has no layout engine, so the APIs React Flow uses to measure the
// canvas don't exist there; these stand-ins let pages render in tests.
class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}

// React Flow reads the canvas zoom back through DOMMatrixReadOnly.
class DOMMatrixReadOnlyStub {
  m22: number
  constructor(transform?: string) {
    const scale = transform?.match(/scale\(([\d.]+)\)/)?.[1]
    this.m22 = scale === undefined ? 1 : Number(scale)
  }
}

if (typeof window !== 'undefined') {
  window.ResizeObserver ??= ResizeObserverStub as unknown as typeof ResizeObserver
  ;(window as unknown as { DOMMatrixReadOnly: unknown }).DOMMatrixReadOnly ??= DOMMatrixReadOnlyStub
  window.matchMedia ??= ((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  })) as typeof window.matchMedia
  window.scrollTo ??= () => {}
  // The app asks "are you sure?" in the page, never with the browser's popup,
  // which some browsers block silently. Any use of it fails the test.
  window.confirm = () => {
    throw new Error('Use ConfirmButton instead of window.confirm')
  }
}

beforeEach(() => {
  if (typeof localStorage !== 'undefined') localStorage.clear()
  // Most tests start on a page, past the start-up screen; its own tests clear this.
  if (typeof sessionStorage !== 'undefined') sessionStorage.setItem(INTRO_SEEN_KEY, '1')
})

afterEach(() => {
  if (typeof document !== 'undefined') cleanup()
})
