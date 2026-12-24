// The start-up screen plays once per visit (per browser tab), not every time
// the student returns to Home.
export const INTRO_SEEN_KEY = 'dhruvast-intro-seen'

export function introAlreadySeen(): boolean {
  try {
    return sessionStorage.getItem(INTRO_SEEN_KEY) === '1'
  } catch {
    return false
  }
}

export function markIntroSeen() {
  try {
    sessionStorage.setItem(INTRO_SEEN_KEY, '1')
  } catch {
    // Storage unavailable: the intro may simply show again next time.
  }
}

export function prefersReducedMotion(): boolean {
  return typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}
