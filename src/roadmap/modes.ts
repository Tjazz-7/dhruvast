import type { Resource, ResourceKind } from './model'

// Different ways into the same topic. Offering several lets each student
// choose, and meeting an idea in more than one form helps it stick. (Matching
// resources to a fixed "learning style" is not supported by research, so
// these are choices, not labels for a type of learner.)
export type LearningMode = 'read' | 'watch' | 'try' | 'course'

export const LEARNING_MODES: { mode: LearningMode; label: string; hint: string }[] = [
  { mode: 'read', label: 'Read', hint: 'Textbooks, notes, articles, and papers' },
  { mode: 'watch', label: 'Watch & listen', hint: 'Lectures and videos' },
  { mode: 'try', label: 'Try it', hint: 'Interactive visualizations, games, and exercises' },
  { mode: 'course', label: 'Full course', hint: 'Structured courses with lessons and practice' },
]

const MODE_OF_KIND: Record<ResourceKind, LearningMode> = {
  book: 'read',
  article: 'read',
  paper: 'read',
  other: 'read',
  video: 'watch',
  interactive: 'try',
  course: 'course',
}

export function modeOf(kind: ResourceKind): LearningMode {
  return MODE_OF_KIND[kind] ?? 'read'
}

export function modesOf(resources: Pick<Resource, 'kind'>[]): LearningMode[] {
  const present = new Set(resources.map((r) => modeOf(r.kind)))
  return LEARNING_MODES.map((m) => m.mode).filter((mode) => present.has(mode))
}

// Resources grouped by mode, with the student's preferred mode first and the
// rest in the usual order. Empty groups are left out.
export function groupByMode<T extends Pick<Resource, 'kind'>>(
  resources: T[],
  preferred: LearningMode | null,
): { mode: LearningMode; label: string; resources: T[] }[] {
  const ordered = preferred
    ? [...LEARNING_MODES.filter((m) => m.mode === preferred), ...LEARNING_MODES.filter((m) => m.mode !== preferred)]
    : LEARNING_MODES
  return ordered
    .map(({ mode, label }) => ({ mode, label, resources: resources.filter((r) => modeOf(r.kind) === mode) }))
    .filter((group) => group.resources.length > 0)
}

// The one resource to suggest first for a step: picked for the student's
// purpose before general ones, general before related, and within that the
// student's preferred mode if the step offers it.
export function suggestedResource<T extends Pick<Resource, 'kind' | 'section'>>(
  resources: T[],
  preferred: LearningMode | null,
): T | null {
  const ranked = [
    ...resources.filter((r) => r.section === 'goal'),
    ...resources.filter((r) => r.section !== 'goal' && r.section !== 'related'),
    ...resources.filter((r) => r.section === 'related'),
  ]
  const inPreferredMode = preferred ? ranked.find((r) => modeOf(r.kind) === preferred) : undefined
  return inPreferredMode ?? ranked[0] ?? null
}

const PREFERENCE_KEY = 'pathfinder-learning-mode'

export function loadPreferredMode(): LearningMode | null {
  try {
    const saved = localStorage.getItem(PREFERENCE_KEY)
    return LEARNING_MODES.some((m) => m.mode === saved) ? (saved as LearningMode) : null
  } catch {
    return null
  }
}

export function savePreferredMode(mode: LearningMode | null) {
  try {
    if (mode) localStorage.setItem(PREFERENCE_KEY, mode)
    else localStorage.removeItem(PREFERENCE_KEY)
  } catch {
    // Storage unavailable: the preference still applies for this visit.
  }
}
