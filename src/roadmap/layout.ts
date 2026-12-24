import type { Roadmap, RoadmapLink } from './model'

// Every shape is this wide (see RoadmapNode.css), so a column's centre is
// simply its left edge plus half of this.
export const NODE_WIDTH = 200
const ROW_GAP = 160
// Extra room below a row with a decision: the diamond is tall, and its
// branches carry labels ("Yes", "Not yet") and a "+" that need space to read.
const DECISION_SPACE = 80
const COLUMN_GAP = 250

// Room kept between an arrow's lane and the boxes it runs past, and between
// two lanes side by side.
const LANE_GAP = 30
// Where an arrow turns: in the empty band between two rows. The tallest
// shape (a decision) is 120 high, so 20 above the next row is always clear.
const TURN_ABOVE_ROW = 20

// The path for an arrow that can't simply go from one row to the next: it
// leaves its step, turns in the gap below that row, travels down (or up) a
// lane clear of every box, and turns in again in the gap above its target.
export type ArrowRoute = { laneX: number; leaveY: number; enterY: number }

export type RoadmapLayout = {
  positions: Map<string, { x: number; y: number }>
  // Links that point back up the roadmap (e.g. "Not yet → practice → check
  // again"). They're drawn, but ignored when deciding which row a step sits in.
  loopLinkIds: Set<string>
  // Routes for loops and for arrows that skip rows; every other arrow goes
  // straight to the next row.
  routes: Map<string, ArrowRoute>
  // Steps nothing on the path from Start leads to (after rerouting a branch,
  // say). They're placed in their own area to the right so they never
  // disturb the roadmap, and marked so the student can reconnect them.
  disconnectedIds: Set<string>
}

// Places each step on a row by its longest path from Start, so every arrow
// (except loops) points downward and the goal always sits at the bottom.
export function layoutRoadmap(roadmap: Roadmap): RoadmapLayout {
  const outgoing = new Map<string, { linkId: string; to: string }[]>()
  for (const step of roadmap.steps) outgoing.set(step.id, [])
  for (const link of roadmap.links) outgoing.get(link.from)?.push({ linkId: link.id, to: link.to })

  // Depth-first search marks links that close a loop.
  const loopLinkIds = new Set<string>()
  const state = new Map<string, 'active' | 'done'>()
  const visit = (id: string) => {
    state.set(id, 'active')
    for (const { linkId, to } of outgoing.get(id) ?? []) {
      if (state.get(to) === 'active') loopLinkIds.add(linkId)
      else if (!state.has(to)) visit(to)
    }
    state.set(id, 'done')
  }
  const startFirst = [...roadmap.steps].sort((a, b) =>
    a.kind === 'start' ? -1 : b.kind === 'start' ? 1 : 0,
  )
  for (const step of startFirst) if (!state.has(step.id)) visit(step.id)

  // Which steps can be reached from Start at all.
  const connected = new Set<string>()
  const startStep = roadmap.steps.find((s) => s.kind === 'start')
  const reach = startStep ? [startStep.id] : []
  while (reach.length > 0) {
    const id = reach.pop()!
    if (connected.has(id)) continue
    connected.add(id)
    for (const { to } of outgoing.get(id) ?? []) reach.push(to)
  }
  const disconnectedIds = new Set(roadmap.steps.filter((s) => !connected.has(s.id)).map((s) => s.id))

  // Longest-path rows over the remaining (loop-free) links, in topological
  // order. Arrows from a disconnected step into the roadmap are drawn, but
  // don't move the roadmap's own steps.
  const forwardLinks = roadmap.links.filter(
    (link) => !loopLinkIds.has(link.id) && connected.has(link.from) === connected.has(link.to),
  )
  const incomingCount = new Map(roadmap.steps.map((s) => [s.id, 0]))
  for (const link of forwardLinks) incomingCount.set(link.to, (incomingCount.get(link.to) ?? 0) + 1)

  const row = new Map(roadmap.steps.map((s) => [s.id, 0]))
  const queue = roadmap.steps.filter((s) => incomingCount.get(s.id) === 0).map((s) => s.id)
  while (queue.length > 0) {
    const id = queue.shift()!
    for (const link of forwardLinks.filter((l) => l.from === id)) {
      row.set(link.to, Math.max(row.get(link.to)!, row.get(id)! + 1))
      incomingCount.set(link.to, incomingCount.get(link.to)! - 1)
      if (incomingCount.get(link.to) === 0) queue.push(link.to)
    }
  }

  const end = roadmap.steps.find((s) => s.kind === 'end')
  if (end) {
    const deepestOther = Math.max(
      0,
      ...roadmap.steps.filter((s) => s !== end && connected.has(s.id)).map((s) => row.get(s.id)!),
    )
    if (row.get(end.id)! <= deepestOther) row.set(end.id, deepestOther + 1)
  }

  // A decision's main branch ("Yes", or its last branch) continues straight
  // down; its other branches step out to the sides, left first. That keeps the
  // main path in one straight column with detours visibly off to one side.
  const branchOffset = (link: RoadmapLink): number => {
    const siblings = forwardLinks.filter((l) => l.from === link.from)
    if (siblings.length < 2) return 0
    const main =
      siblings.find((l) => l.label.trim().toLowerCase() === 'yes') ?? siblings[siblings.length - 1]
    if (link.id === main.id) return 0
    const sideIndex = siblings.filter((l) => l.id !== main.id).findIndex((l) => l.id === link.id)
    const distance = Math.floor(sideIndex / 2) + 1
    return (sideIndex % 2 === 0 ? -distance : distance) * COLUMN_GAP
  }

  // The spine: the main path from Start, following each decision's main
  // branch, to the goal. It stays in one straight column however steps are
  // added around it, so the roadmap never kinks sideways after an edit.
  const spine = new Set<string>()
  const start = roadmap.steps.find((s) => s.kind === 'start')
  for (let id = start?.id; id && !spine.has(id); ) {
    spine.add(id)
    const next = forwardLinks.find((l) => l.from === id && branchOffset(l) === 0)
    id = next?.to
  }

  // Each step aims for the spot its parents point it to (a spine step stays
  // on the spine), then steps sharing a row are nudged apart just enough not
  // to overlap — around the spine step, which never moves. The roadmap and
  // any disconnected steps are placed separately.
  const centers = new Map<string, number>()
  const rowCount = Math.max(0, ...row.values()) + 1
  const placeGroup = (inGroup: (id: string) => boolean) => {
    for (let r = 0; r < rowCount; r++) {
      const wanted = roadmap.steps
        .filter((s) => row.get(s.id) === r && inGroup(s.id))
        .map((step, index) => {
          if (spine.has(step.id)) return { id: step.id, index, x: 0 }
          const aims = forwardLinks
            .filter((l) => l.to === step.id && centers.has(l.from))
            .map((l) => centers.get(l.from)! + branchOffset(l))
          const x = aims.length > 0 ? aims.reduce((a, b) => a + b, 0) / aims.length : 0
          return { id: step.id, index, x }
        })
        .sort((a, b) => a.x - b.x || a.index - b.index)

      const placed: number[] = []
      wanted.forEach((item, i) => {
        placed.push(i === 0 ? item.x : Math.max(item.x, placed[i - 1] + COLUMN_GAP))
      })
      // Shift the row back so its spine step sits on the spine; with no spine
      // step, spread any nudging evenly so the row stays centred on its parents.
      const spineIndex = wanted.findIndex((item) => spine.has(item.id))
      const drift =
        spineIndex >= 0
          ? placed[spineIndex]
          : placed.reduce((sum, x, i) => sum + (x - wanted[i].x), 0) / Math.max(1, placed.length)
      wanted.forEach((item, i) => centers.set(item.id, placed[i] - drift))
    }
  }
  placeGroup((id) => connected.has(id))
  if (disconnectedIds.size > 0) {
    placeGroup((id) => disconnectedIds.has(id))
    // Move them clear of the roadmap, to its right.
    const roadmapRight = Math.max(0, ...[...connected].map((id) => centers.get(id)!))
    const groupLeft = Math.min(...[...disconnectedIds].map((id) => centers.get(id)!))
    for (const id of disconnectedIds) centers.set(id, centers.get(id)! - groupLeft + roadmapRight + COLUMN_GAP * 1.5)
  }

  // Where each row starts.
  const rowTop = [0]
  for (let r = 1; r <= rowCount; r++) {
    const hasDecision = roadmap.steps.some((s) => s.kind === 'decision' && row.get(s.id) === r - 1)
    rowTop.push(rowTop[r - 1] + ROW_GAP + (hasDecision ? DECISION_SPACE : 0))
  }

  const positions = new Map<string, { x: number; y: number }>()
  for (const step of roadmap.steps) {
    positions.set(step.id, { x: centers.get(step.id)! - NODE_WIDTH / 2, y: rowTop[row.get(step.id)!] })
  }

  // Arrows that loop back up, or skip over rows, get a route of their own.
  // A skipping arrow goes straight down when nothing is in its way; otherwise
  // it — like every loop — takes a lane outside all the boxes it passes, on
  // its own side of the spine. Lanes covering the same rows sit side by side.
  const routes = new Map<string, ArrowRoute>()
  const usedLanes: { top: number; bottom: number; x: number; side: -1 | 1 }[] = []
  const boxesOnRows = (top: number, bottom: number) =>
    roadmap.steps.filter((s) => row.get(s.id)! >= top && row.get(s.id)! <= bottom).map((s) => centers.get(s.id)!)
  const needingRoutes = roadmap.links
    .map((link) => {
      const from = row.get(link.from)!
      const to = row.get(link.to)!
      return { link, from, to, top: Math.min(from, to), bottom: Math.max(from, to) }
    })
    .filter(({ from, to }) => to - from !== 1)
    // Shorter routes first, so they hug the boxes and longer ones go around them.
    .sort((a, b) => a.bottom - a.top - (b.bottom - b.top))

  for (const { link, from, to, top, bottom } of needingRoutes) {
    const sourceX = centers.get(link.from)!
    const isLoop = loopLinkIds.has(link.id)
    // An arrow going back up (a loop, or from a disconnected step) passes
    // every row from its target to its source; one going down skips only the
    // rows in between.
    const goesUp = to <= from
    const passed = goesUp ? boxesOnRows(top, bottom) : boxesOnRows(top + 1, bottom - 1)
    const blocked = passed.some((x) => Math.abs(x - sourceX) < NODE_WIDTH / 2 + LANE_GAP / 2)
    let laneX = sourceX
    if (goesUp || blocked) {
      const side: -1 | 1 = isLoop || sourceX <= 0 ? -1 : 1
      const edge = side < 0 ? Math.min(...passed) - NODE_WIDTH / 2 : Math.max(...passed) + NODE_WIDTH / 2
      laneX = edge + side * LANE_GAP
      for (const lane of usedLanes) {
        if (lane.side === side && lane.top <= bottom && top <= lane.bottom) {
          laneX = side < 0 ? Math.min(laneX, lane.x - LANE_GAP) : Math.max(laneX, lane.x + LANE_GAP)
        }
      }
      usedLanes.push({ top, bottom, x: laneX, side })
    }
    routes.set(link.id, {
      laneX,
      leaveY: rowTop[from + 1] - TURN_ABOVE_ROW,
      enterY: rowTop[to] - TURN_ABOVE_ROW,
    })
  }

  return { positions, loopLinkIds, routes, disconnectedIds }
}
