import { describe, expect, it } from 'vitest'
import { planRoadmap } from '../library/planner'
import { layoutRoadmap, NODE_WIDTH } from './layout'
import { createExampleRoadmap, insertOnLink, setLink, type Roadmap } from './model'

// Each shape's height on screen (RoadmapNode.css): a step can grow a little
// with a long title, so it's measured generously.
const HEIGHT = { start: 56, end: 56, step: 100, decision: 120 } as const

type Box = { x1: number; x2: number; y1: number; y2: number; cx: number }

// How readable a roadmap's layout is: boxes that overlap, arrows drawn through
// a step they don't belong to, and how often the main path bends sideways.
function readability(roadmap: Roadmap) {
  const { positions, routes, loopLinkIds } = layoutRoadmap(roadmap)
  const box = (id: string): Box => {
    const step = roadmap.steps.find((s) => s.id === id)!
    const p = positions.get(id)!
    return { x1: p.x, x2: p.x + NODE_WIDTH, y1: p.y, y2: p.y + HEIGHT[step.kind], cx: p.x + NODE_WIDTH / 2 }
  }
  const ids = roadmap.steps.map((s) => s.id)

  let overlaps = 0
  for (let i = 0; i < ids.length; i++) {
    for (let j = i + 1; j < ids.length; j++) {
      const a = box(ids[i])
      const b = box(ids[j])
      if (a.x1 < b.x2 && b.x1 < a.x2 && a.y1 < b.y2 && b.y1 < a.y2) overlaps++
    }
  }

  // The arrows as RoadmapEdge draws them: a route if the layout gave one,
  // otherwise React Flow's step path, which turns halfway between the rows.
  const arrowsThroughSteps: string[] = []
  for (const link of roadmap.links) {
    const s = box(link.from)
    const t = box(link.to)
    const route = routes.get(link.id)
    const points: [number, number][] = route
      ? [[s.cx, s.y2], [s.cx, route.leaveY], [route.laneX, route.leaveY], [route.laneX, route.enterY], [t.cx, route.enterY], [t.cx, t.y1]]
      : [[s.cx, s.y2], [s.cx, (s.y2 + t.y1) / 2], [t.cx, (s.y2 + t.y1) / 2], [t.cx, t.y1]]
    for (const id of ids) {
      if (id === link.from || id === link.to) continue
      const b = box(id)
      const hits = points.slice(1).some(([x2, y2], k) => {
        const [x1, y1] = points[k]
        return x1 === x2
          ? x1 > b.x1 && x1 < b.x2 && Math.max(y1, y2) > b.y1 && Math.min(y1, y2) < b.y2
          : y1 > b.y1 && y1 < b.y2 && Math.max(x1, x2) > b.x1 && Math.min(x1, x2) < b.x2
      })
      if (hits) arrowsThroughSteps.push(roadmap.steps.find((s) => s.id === id)!.title)
    }
  }

  // Follow "Yes" (or the only way forward) from Start to the goal.
  let bends = 0
  const seen = new Set<string>()
  for (let id = roadmap.steps.find((s) => s.kind === 'start')!.id; !seen.has(id); ) {
    seen.add(id)
    const forward = roadmap.links.filter((l) => l.from === id && !loopLinkIds.has(l.id))
    if (forward.length === 0) break
    const next = (forward.find((l) => l.label === 'Yes') ?? forward[forward.length - 1]).to
    if (Math.abs(box(next).cx - box(id).cx) > 1) bends++
    id = next
  }
  return { overlaps, arrowsThroughSteps, bends }
}

const clean = { overlaps: 0, arrowsThroughSteps: [], bends: 0 }

// Every way of adding to a roadmap: a step or a decision on each arrow, then
// a further decision on each arrow out of what was just added (back-to-back
// decisions, and a decision inside a "Not yet" branch).
function editsOf(base: Roadmap): [string, Roadmap][] {
  const title = (id: string) => base.steps.find((s) => s.id === id)?.title ?? '(new)'
  const edits: [string, Roadmap][] = []
  for (const link of base.links) {
    for (const kind of ['step', 'decision'] as const) {
      const once = insertOnLink(base, link.id, kind)
      const where = `${kind} between “${title(link.from)}” and “${title(link.to)}”`
      edits.push([where, once.roadmap])
      for (const next of once.roadmap.links.filter((l) => l.from === once.newStepId)) {
        edits.push([`${where}, then a decision on its “${next.label || 'next'}” arrow`, insertOnLink(once.roadmap, next.id, 'decision').roadmap])
      }
    }
  }
  return edits
}

describe('the roadmap stays readable after edits', () => {
  const bases: [string, Roadmap][] = [
    ['the example roadmap', createExampleRoadmap()],
    [
      'a planned roadmap with checkpoints and purpose steps',
      planRoadmap({ statement: 'interview', subjectId: 'dsa', startLevel: 1, targetLevel: 3, purpose: 'interview' }),
    ],
  ]

  it.each(bases)('%s starts readable', (_name, base) => {
    expect(readability(base)).toEqual(clean)
  })

  // Regression: adding a decision shifted everything below it half a column
  // (the step after it centred itself between "Yes" and "Practice more"), so
  // the main path kinked; loop arrows and back-to-back decisions drew arrows
  // straight through other steps.
  it.each(bases)('%s stays readable after any step or decision is added', (_name, base) => {
    const problems = editsOf(base)
      .map(([where, roadmap]) => ({ where, ...readability(roadmap) }))
      .filter((r) => r.overlaps > 0 || r.arrowsThroughSteps.length > 0 || r.bends > 0)
    expect(problems).toEqual([])
  })

  // Regression: re-pointing a branch with "Leads to" could leave steps with no
  // way in; they floated up to the top rows and jumbled the roadmap.
  it.each(bases)('%s stays readable after any branch is re-pointed anywhere', (_name, base) => {
    const problems: unknown[] = []
    for (const decision of base.steps.filter((s) => s.kind === 'decision')) {
      for (const link of base.links.filter((l) => l.from === decision.id)) {
        for (const target of base.steps.filter((s) => s.kind !== 'start' && s.id !== decision.id)) {
          const roadmap = setLink(base, link.id, { to: target.id })
          const result = readability(roadmap)
          const { positions, disconnectedIds } = layoutRoadmap(roadmap)
          const connectedRight = Math.max(
            ...roadmap.steps.filter((s) => !disconnectedIds.has(s.id)).map((s) => positions.get(s.id)!.x + NODE_WIDTH),
          )
          const setAsideLeft = Math.min(...[...disconnectedIds].map((id) => positions.get(id)!.x))
          const tidy = result.overlaps === 0 && result.arrowsThroughSteps.length === 0 && result.bends === 0
          if (!tidy || (disconnectedIds.size > 0 && setAsideLeft <= connectedRight)) {
            problems.push({ branch: `${decision.title} [${link.label}] → ${target.title}`, ...result })
          }
        }
      }
    }
    expect(problems).toEqual([])
  })

  it('sets steps nothing leads to aside on the right, without moving the path', () => {
    const base = createExampleRoadmap()
    const decision = base.steps.find((s) => s.kind === 'decision')!
    const notYet = base.links.find((l) => l.from === decision.id && l.label === 'Not yet')!
    const yes = base.links.find((l) => l.from === decision.id && l.label === 'Yes')!
    // Point "Not yet" where "Yes" goes: the practice step is left with no way in.
    const roadmap = setLink(base, notYet.id, { to: yes.to })
    const before = layoutRoadmap(base).positions
    const { positions, disconnectedIds } = layoutRoadmap(roadmap)
    expect([...disconnectedIds].map((id) => roadmap.steps.find((s) => s.id === id)!.title)).toEqual(['Trace small examples'])
    for (const step of roadmap.steps.filter((s) => !disconnectedIds.has(s.id) && s.kind !== 'end')) {
      expect(positions.get(step.id)!.x).toBe(before.get(step.id)!.x)
    }
  })

  it('keeps the main path in one straight column', () => {
    const base = createExampleRoadmap()
    const { roadmap } = insertOnLink(base, base.links[1].id, 'decision')
    const { positions } = layoutRoadmap(roadmap)
    const start = roadmap.steps.find((s) => s.kind === 'start')!
    const end = roadmap.steps.find((s) => s.kind === 'end')!
    expect(positions.get(end.id)!.x).toBe(positions.get(start.id)!.x)
  })
})
