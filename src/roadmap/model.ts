export type StepKind = 'start' | 'step' | 'decision' | 'end'

export type ResourceKind =
  | 'course'
  | 'book'
  | 'paper'
  | 'video'
  | 'interactive'
  | 'article'
  | 'other'

export type Resource = {
  id: string
  title: string
  url: string
  kind: ResourceKind
  // Resources the planner picked for the student's purpose ("goal") or from a
  // neighboring topic ("related") are listed apart from the step's general
  // ones; `note` says which purpose or topic. Resources a student adds have neither.
  section?: 'goal' | 'related'
  note?: string
}

export type RoadmapStep = {
  id: string
  kind: StepKind
  title: string
  description: string
  resources: Resource[]
  // A topic the student's goal asked for by name, as opposed to a
  // prerequisite the planner added on the way there.
  focus?: boolean
}

// A detour like "Not yet → review → ask again": a step whose arrow leads back
// to the decision that sent the student there. It's practice, not a topic.
export function isDetour(roadmap: Roadmap, step: RoadmapStep): boolean {
  if (step.kind !== 'step') return false
  return outgoingLinks(roadmap, step.id).some((out) => {
    const target = roadmap.steps.find((s) => s.id === out.to)
    return target?.kind === 'decision' && roadmap.links.some((l) => l.from === target.id && l.to === step.id)
  })
}

// A step's own resources: everything but the "Related" ones from topics next
// door, which the panel folds under "Go further". What a step's count means,
// on the map and in the Goals preview (a cold-user test found a card saying 5
// over a list of 3, 2026-11-29).
export function ownResources(step: RoadmapStep): Resource[] {
  return step.resources.filter((resource) => resource.section !== 'related')
}

// The steps that are topics to learn: excludes Start, the goal, decisions,
// and detours.
export function topicSteps(roadmap: Roadmap): RoadmapStep[] {
  return roadmap.steps.filter((step) => step.kind === 'step' && !isDetour(roadmap, step))
}

// A decision's links carry a branch label ("Yes", "Not yet"); others leave it empty.
export type RoadmapLink = {
  id: string
  from: string
  to: string
  label: string
}

export type Roadmap = {
  steps: RoadmapStep[]
  links: RoadmapLink[]
}

const STORAGE_KEY = 'pathfinder-roadmap-v2'

export const newId = () => crypto.randomUUID()

export function makeStep(kind: StepKind, title: string, description = ''): RoadmapStep {
  return { id: newId(), kind, title, description, resources: [] }
}

export function makeLink(from: string, to: string, label = ''): RoadmapLink {
  return { id: newId(), from, to, label }
}

export function createRoadmap(goal: string): Roadmap {
  const start = makeStep('start', 'Start here')
  const first = makeStep('step', 'First step')
  const end = makeStep('end', goal)
  return {
    steps: [start, first, end],
    links: [makeLink(start.id, first.id), makeLink(first.id, end.id)],
  }
}

export function goalOf(roadmap: Roadmap): string {
  return roadmap.steps.find((step) => step.kind === 'end')?.title ?? ''
}

export function outgoingLinks(roadmap: Roadmap, stepId: string): RoadmapLink[] {
  return roadmap.links.filter((link) => link.from === stepId)
}

// The first step along the roadmap's main path (following each decision's
// "Yes") that hasn't been studied yet — the natural thing to do next.
export function nextUnstudiedStep(roadmap: Roadmap, studied: Map<string, number>): RoadmapStep | null {
  const topics = new Set(topicSteps(roadmap).map((s) => s.id))
  let current = roadmap.steps.find((s) => s.kind === 'start')
  const visited = new Set<string>()
  while (current && !visited.has(current.id)) {
    visited.add(current.id)
    if (topics.has(current.id) && !studied.has(current.id)) return current
    const links = outgoingLinks(roadmap, current.id)
    const next = links.find((l) => l.label.trim().toLowerCase() === 'yes') ?? links[links.length - 1]
    current = next ? roadmap.steps.find((s) => s.id === next.to) : undefined
  }
  return null
}

export function updateStep(
  roadmap: Roadmap,
  stepId: string,
  patch: Partial<Pick<RoadmapStep, 'title' | 'description' | 'resources'>>,
): Roadmap {
  return {
    ...roadmap,
    steps: roadmap.steps.map((step) => (step.id === stepId ? { ...step, ...patch } : step)),
  }
}

// Splits an arrow in two with a new step in the middle. A new decision gets
// two branches: "Yes" carries on to where the arrow went, "Not yet" goes
// through a new step and then rejoins — the usual shape of a flowchart check.
export function insertOnLink(
  roadmap: Roadmap,
  linkId: string,
  kind: 'step' | 'decision',
): { roadmap: Roadmap; newStepId: string } {
  const link = roadmap.links.find((l) => l.id === linkId)
  if (!link) return { roadmap, newStepId: '' }

  const otherLinks = roadmap.links.filter((l) => l.id !== linkId)

  if (kind === 'step') {
    const step = makeStep('step', 'New step')
    return {
      roadmap: {
        steps: [...roadmap.steps, step],
        links: [...otherLinks, makeLink(link.from, step.id, link.label), makeLink(step.id, link.to)],
      },
      newStepId: step.id,
    }
  }

  const decision = makeStep('decision', 'Ready to move on?')
  const practice = makeStep('step', 'Practice more')
  return {
    roadmap: {
      steps: [...roadmap.steps, decision, practice],
      links: [
        ...otherLinks,
        makeLink(link.from, decision.id, link.label),
        makeLink(decision.id, link.to, 'Yes'),
        makeLink(decision.id, practice.id, 'Not yet'),
        makeLink(practice.id, link.to),
      ],
    },
    newStepId: decision.id,
  }
}

export function setLink(
  roadmap: Roadmap,
  linkId: string,
  patch: Partial<Pick<RoadmapLink, 'to' | 'label'>>,
): Roadmap {
  return {
    ...roadmap,
    links: roadmap.links.map((link) => (link.id === linkId ? { ...link, ...patch } : link)),
  }
}

function reachableFrom(roadmap: Roadmap, fromId: string, avoidId?: string): Set<string> {
  const seen = new Set<string>()
  const queue = [fromId]
  while (queue.length > 0) {
    const id = queue.shift()!
    if (seen.has(id) || id === avoidId) continue
    seen.add(id)
    for (const link of outgoingLinks(roadmap, id)) queue.push(link.to)
  }
  return seen
}

// Steps a change would cut off: reachable from Start before it, but not after.
// Re-pointing a branch can do this, so the panel asks before it happens.
export function stepsCutOffBy(before: Roadmap, after: Roadmap): RoadmapStep[] {
  const startId = before.steps.find((s) => s.kind === 'start')?.id
  if (!startId) return []
  const wasReachable = reachableFrom(before, startId)
  const isReachable = reachableFrom(after, startId)
  return before.steps.filter((s) => wasReachable.has(s.id) && !isReachable.has(s.id))
}

// Steps nothing on the path from Start leads to.
export function disconnectedSteps(roadmap: Roadmap): RoadmapStep[] {
  const startId = roadmap.steps.find((s) => s.kind === 'start')?.id
  const reachable = startId ? reachableFrom(roadmap, startId) : new Set<string>()
  return roadmap.steps.filter((s) => !reachable.has(s.id))
}

// Where arrows into a deleted step should go instead. For a decision, prefer
// a branch that still leads to the goal without passing back through it, so
// deleting a decision never strands the rest of the roadmap in a loop.
function successorOf(roadmap: Roadmap, stepId: string): string | undefined {
  const endId = roadmap.steps.find((s) => s.kind === 'end')?.id
  const branches = outgoingLinks(roadmap, stepId)
  const forward = branches.find(
    (link) => endId !== undefined && reachableFrom(roadmap, link.to, stepId).has(endId),
  )
  return (forward ?? branches[0])?.to
}

function applyDelete(roadmap: Roadmap, stepId: string): Roadmap {
  const successor = successorOf(roadmap, stepId)
  const links = roadmap.links
    .filter((link) => link.from !== stepId)
    .map((link) => (link.to === stepId && successor ? { ...link, to: successor } : link))
    .filter((link) => link.to !== stepId && link.from !== link.to)

  const withoutStep = { steps: roadmap.steps.filter((s) => s.id !== stepId), links }
  const startId = withoutStep.steps.find((s) => s.kind === 'start')?.id
  const reachable = startId ? reachableFrom(withoutStep, startId) : new Set<string>()
  const keep = (id: string) =>
    reachable.has(id) || withoutStep.steps.find((s) => s.id === id)?.kind === 'end'

  return {
    steps: withoutStep.steps.filter((s) => keep(s.id)),
    links: withoutStep.links.filter((l) => keep(l.from) && keep(l.to)),
  }
}

// How many steps a delete would remove in total, so the page can warn before
// a decision takes the steps on its other branch with it.
export function stepsRemovedByDelete(roadmap: Roadmap, stepId: string): number {
  return roadmap.steps.length - applyDelete(roadmap, stepId).steps.length
}

export function deleteStep(roadmap: Roadmap, stepId: string): Roadmap {
  const step = roadmap.steps.find((s) => s.id === stepId)
  if (!step || step.kind === 'start' || step.kind === 'end') return roadmap
  return applyDelete(roadmap, stepId)
}

const STEP_KINDS: StepKind[] = ['start', 'step', 'decision', 'end']

function isStep(value: unknown): value is RoadmapStep {
  const s = value as RoadmapStep
  return (
    typeof s === 'object' &&
    s !== null &&
    typeof s.id === 'string' &&
    STEP_KINDS.includes(s.kind) &&
    typeof s.title === 'string' &&
    typeof s.description === 'string' &&
    Array.isArray(s.resources) &&
    s.resources.every((r) => typeof r?.title === 'string' && typeof r?.url === 'string')
  )
}

// A saved roadmap is only used if it's structurally sound — one Start, one
// goal, and every arrow pointing at a real step — since a broken one would
// crash the layout. Anything else is treated as no roadmap.
export function isValidRoadmap(value: unknown): value is Roadmap {
  const roadmap = value as Roadmap
  if (typeof roadmap !== 'object' || roadmap === null) return false
  if (!Array.isArray(roadmap.steps) || !Array.isArray(roadmap.links)) return false
  if (!roadmap.steps.every(isStep)) return false
  const ids = new Set(roadmap.steps.map((s) => s.id))
  if (ids.size !== roadmap.steps.length) return false
  if (roadmap.steps.filter((s) => s.kind === 'start').length !== 1) return false
  if (roadmap.steps.filter((s) => s.kind === 'end').length !== 1) return false
  return roadmap.links.every(
    (l) => typeof l?.id === 'string' && ids.has(l.from) && ids.has(l.to) && typeof l.label === 'string',
  )
}

export function loadRoadmap(): Roadmap | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    return isValidRoadmap(parsed) ? parsed : null
  } catch {
    return null
  }
}

export function saveRoadmap(roadmap: Roadmap | null) {
  try {
    if (roadmap) localStorage.setItem(STORAGE_KEY, JSON.stringify(roadmap))
    else localStorage.removeItem(STORAGE_KEY)
  } catch {
    // Storage unavailable: the roadmap still works for this visit.
  }
}

export function createExampleRoadmap(): Roadmap {
  const start = makeStep('start', 'Start here')
  const idea = makeStep(
    'step',
    'What recursion is',
    'A function that solves a problem by solving a smaller version of the same problem — the same idea behind fractals and nested folders.',
  )
  idea.resources = [
    {
      id: newId(),
      title: 'Algorithms, ch. 1: Recursion — Jeff Erickson, Illinois',
      url: 'https://jeffe.cs.illinois.edu/teaching/algorithms/book/01-recursion.pdf',
      kind: 'book',
    },
  ]
  const stack = makeStep(
    'step',
    'The call stack',
    'Seeing how each call waits for the smaller one underneath it is the moment recursion stops feeling like magic.',
  )
  stack.resources = [
    {
      id: newId(),
      title: 'Recursive algorithms — Khan Academy (with Dartmouth)',
      url: 'https://www.khanacademy.org/computing/computer-science/algorithms/recursive-algorithms/a/recursion',
      kind: 'course',
    },
  ]
  const check = makeStep('decision', 'Can you trace a recursive call by hand?')
  const practice = makeStep(
    'step',
    'Trace small examples',
    'Walk through factorial(3) on paper, one call at a time.',
  )
  const trees = makeStep(
    'step',
    'Recursive structures: trees',
    'A tree is made of smaller trees, so recursion fits it perfectly.',
  )
  trees.resources = [
    {
      id: newId(),
      title: 'Open Data Structures, ch. 6: Binary Trees',
      url: 'https://opendatastructures.org/ods-java/6_Binary_Trees.html',
      kind: 'book',
    },
  ]
  const end = makeStep('end', 'Understand recursion')

  return {
    steps: [start, idea, stack, check, practice, trees, end],
    links: [
      makeLink(start.id, idea.id),
      makeLink(idea.id, stack.id),
      makeLink(stack.id, check.id),
      makeLink(check.id, trees.id, 'Yes'),
      makeLink(check.id, practice.id, 'Not yet'),
      makeLink(practice.id, check.id),
      makeLink(trees.id, end.id),
    ],
  }
}
