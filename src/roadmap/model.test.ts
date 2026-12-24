import { describe, expect, it } from 'vitest'
import { layoutRoadmap } from './layout'
import {
  createExampleRoadmap,
  createRoadmap,
  deleteStep,
  disconnectedSteps,
  insertOnLink,
  outgoingLinks,
  setLink,
  stepsCutOffBy,
  stepsRemovedByDelete,
  topicSteps,
  type Roadmap,
} from './model'

const stepByTitle = (roadmap: Roadmap, title: string) => {
  const step = roadmap.steps.find((s) => s.title === title)
  if (!step) throw new Error(`No step titled ${title}`)
  return step
}

const nextTitles = (roadmap: Roadmap, title: string) =>
  outgoingLinks(roadmap, stepByTitle(roadmap, title).id).map(
    (link) => roadmap.steps.find((s) => s.id === link.to)?.title,
  )

describe('createRoadmap', () => {
  it('starts as Start → First step → goal', () => {
    const roadmap = createRoadmap('Learn compilers')
    expect(nextTitles(roadmap, 'Start here')).toEqual(['First step'])
    expect(nextTitles(roadmap, 'First step')).toEqual(['Learn compilers'])
  })
})

describe('insertOnLink', () => {
  it('puts a new step in the middle of an arrow', () => {
    const roadmap = createRoadmap('Goal')
    const link = outgoingLinks(roadmap, stepByTitle(roadmap, 'First step').id)[0]
    const { roadmap: next } = insertOnLink(roadmap, link.id, 'step')
    expect(nextTitles(next, 'First step')).toEqual(['New step'])
    expect(nextTitles(next, 'New step')).toEqual(['Goal'])
  })

  it('gives a new decision a Yes branch and a Not-yet branch that rejoin', () => {
    const roadmap = createRoadmap('Goal')
    const link = outgoingLinks(roadmap, stepByTitle(roadmap, 'First step').id)[0]
    const { roadmap: next, newStepId } = insertOnLink(roadmap, link.id, 'decision')
    const branches = outgoingLinks(next, newStepId)
    expect(branches.map((b) => b.label).sort()).toEqual(['Not yet', 'Yes'])
    expect(nextTitles(next, 'Practice more')).toEqual(['Goal'])
  })
})

describe('deleteStep', () => {
  it('reconnects the arrow around a deleted step', () => {
    const roadmap = createExampleRoadmap()
    const next = deleteStep(roadmap, stepByTitle(roadmap, 'The call stack').id)
    expect(nextTitles(next, 'What recursion is')).toEqual(['Can you trace a recursive call by hand?'])
  })

  it('keeps the path to the goal when a decision with a loop is deleted', () => {
    const roadmap = createExampleRoadmap()
    const decision = stepByTitle(roadmap, 'Can you trace a recursive call by hand?')
    expect(stepsRemovedByDelete(roadmap, decision.id)).toBe(2)

    const next = deleteStep(roadmap, decision.id)
    expect(nextTitles(next, 'The call stack')).toEqual(['Recursive structures: trees'])
    expect(next.steps.some((s) => s.title === 'Trace small examples')).toBe(false)
    expect(next.steps.some((s) => s.kind === 'end')).toBe(true)
  })

  it('never deletes Start or the goal', () => {
    const roadmap = createRoadmap('Goal')
    const start = roadmap.steps.find((s) => s.kind === 'start')!
    const end = roadmap.steps.find((s) => s.kind === 'end')!
    expect(deleteStep(roadmap, start.id)).toBe(roadmap)
    expect(deleteStep(roadmap, end.id)).toBe(roadmap)
  })
})

describe('stepsCutOffBy', () => {
  it('names the steps a re-pointed branch would leave with no way in', () => {
    const roadmap = createExampleRoadmap()
    const decision = roadmap.steps.find((s) => s.kind === 'decision')!
    const notYet = outgoingLinks(roadmap, decision.id).find((l) => l.label === 'Not yet')!
    const yes = outgoingLinks(roadmap, decision.id).find((l) => l.label === 'Yes')!
    const after = setLink(roadmap, notYet.id, { to: yes.to })
    expect(stepsCutOffBy(roadmap, after).map((s) => s.title)).toEqual(['Trace small examples'])
    expect(disconnectedSteps(after).map((s) => s.title)).toEqual(['Trace small examples'])
  })

  it('is empty when every step can still be reached', () => {
    const roadmap = createExampleRoadmap()
    const { roadmap: withDecision } = insertOnLink(roadmap, roadmap.links[0].id, 'decision')
    expect(stepsCutOffBy(roadmap, withDecision)).toEqual([])
    expect(disconnectedSteps(withDecision)).toEqual([])
  })
})

describe('topicSteps', () => {
  it('leaves out detours that loop back to a checkpoint', () => {
    const titles = topicSteps(createExampleRoadmap()).map((s) => s.title)
    expect(titles).toEqual(['What recursion is', 'The call stack', 'Recursive structures: trees'])
  })

  it('keeps a step a new decision sends forward, since it doesn’t loop back', () => {
    const roadmap = createRoadmap('Goal')
    const link = outgoingLinks(roadmap, stepByTitle(roadmap, 'First step').id)[0]
    const { roadmap: next } = insertOnLink(roadmap, link.id, 'decision')
    expect(topicSteps(next).map((s) => s.title)).toEqual(['First step', 'Practice more'])
  })
})

describe('layoutRoadmap', () => {
  it('keeps a decision’s Yes branch straight below it and puts the detour to the side', () => {
    const roadmap = createExampleRoadmap()
    const { positions } = layoutRoadmap(roadmap)
    const x = (title: string) => positions.get(stepByTitle(roadmap, title).id)!.x
    const decision = 'Can you trace a recursive call by hand?'
    expect(x('Recursive structures: trees')).toBe(x(decision))
    expect(x('Trace small examples')).toBeLessThan(x(decision))
    expect(x('Understand recursion')).toBe(x(decision))
  })

  it('puts the goal on the bottom row and marks loops', () => {
    const roadmap = createExampleRoadmap()
    const { positions, loopLinkIds } = layoutRoadmap(roadmap)
    const goal = roadmap.steps.find((s) => s.kind === 'end')!
    const goalY = positions.get(goal.id)!.y
    for (const step of roadmap.steps) expect(positions.get(step.id)!.y).toBeLessThanOrEqual(goalY)

    const practice = stepByTitle(roadmap, 'Trace small examples')
    const loop = outgoingLinks(roadmap, practice.id)[0]
    expect(loopLinkIds.has(loop.id)).toBe(true)
  })
})
