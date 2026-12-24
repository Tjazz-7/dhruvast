import { describe, expect, it } from 'vitest'
import { findFocusTopics, LEVELS, planRoadmap, suggestSubject, type GoalInput } from './planner'
import { purposesFor } from './purposes'
import { SUBJECTS, categoriesOf, type Level, type Subject, type Topic } from './subjects'

// The owner asked for every subject to be tried with many goals and every
// combination of the Goals page's options (where you're starting, how far to
// go, narrowing to areas, what it's for), checking that the roadmap and its
// resources fit what was typed and chosen. Two goals per subject: one naming a
// specific topic, one general.
const GOALS: { subjectId: string; goal: string; namesTopic: string | null }[] = [
  { subjectId: 'dsa', goal: 'I want to understand hash tables', namesTopic: 'dsa-hashing' },
  { subjectId: 'dsa', goal: 'Get better at algorithms', namesTopic: null },
  { subjectId: 'web', goal: 'Learn React', namesTopic: 'web-react' },
  { subjectId: 'web', goal: 'Learn to make a website', namesTopic: null },
  { subjectId: 'ml', goal: 'Understand neural networks', namesTopic: 'ml-neural-networks' },
  { subjectId: 'ml', goal: 'Learn machine learning', namesTopic: null },
  { subjectId: 'python', goal: 'Learn Python dictionaries', namesTopic: 'py-collections' },
  { subjectId: 'python', goal: 'Learn Python', namesTopic: null },
  { subjectId: 'databases', goal: 'Learn SQL joins', namesTopic: 'db-joins' },
  { subjectId: 'databases', goal: 'Learn databases', namesTopic: null },
  { subjectId: 'systems', goal: 'Understand virtual memory', namesTopic: 'sys-virtual-memory' },
  { subjectId: 'systems', goal: 'Learn operating systems', namesTopic: null },
  { subjectId: 'networks-security', goal: 'Learn how DNS works', namesTopic: 'net-web-protocols' },
  { subjectId: 'networks-security', goal: 'Get into cybersecurity', namesTopic: null },
  { subjectId: 'swe', goal: 'Learn git', namesTopic: 'swe-git' },
  { subjectId: 'swe', goal: 'Become a better software engineer', namesTopic: null },
]

const LEVEL_VALUES = LEVELS.map((l) => l.value)

// Every topic a topic builds on, however far back.
function allPrerequisites(subject: Subject, topic: Topic): Set<string> {
  const byId = new Map(subject.topics.map((t) => [t.id, t]))
  const found = new Set<string>()
  const visit = (id: string) => {
    for (const prerequisite of byId.get(id)!.prerequisites) {
      if (!found.has(prerequisite)) {
        found.add(prerequisite)
        visit(prerequisite)
      }
    }
  }
  visit(topic.id)
  return found
}

// Everything that should be true of a roadmap built from this goal and these
// options. Returns what's wrong, so one run lists every problem at once.
function problemsWith(goal: GoalInput, subject: Subject): string[] {
  const problems: string[] = []
  const label = `${goal.statement} [${goal.startLevel}→${goal.targetLevel}${goal.categories ? ` ${goal.categories}` : ''}${goal.purpose ? ` ${goal.purpose}` : ''}]`
  const roadmap = planRoadmap(goal)
  const byTitle = new Map(subject.topics.map((t) => [t.title, t]))
  const topicSteps = roadmap.steps.filter((s) => s.kind === 'step' && byTitle.has(s.title))
  const topics = topicSteps.map((s) => byTitle.get(s.title)!)
  const topicIds = new Set(topics.map((t) => t.id))
  const named = findFocusTopics(subject, goal.statement)
  const chosen = subject.topics.filter((t) => goal.categories?.includes(t.category) && t.level >= goal.startLevel)
  const focus = [...named, ...chosen]
  const target = Math.max(goal.startLevel, goal.targetLevel)

  if (topics.length === 0) problems.push(`${label}: no topics at all`)
  if (roadmap.steps.find((s) => s.kind === 'end')?.title !== goal.statement) problems.push(`${label}: goal missing at the end`)

  // Topics named in the goal or in the chosen areas are on the roadmap.
  for (const topic of focus) if (!topicIds.has(topic.id)) problems.push(`${label}: missing ${topic.title}`)

  // Nothing else sneaks in: with a focus, only what it needs first; without
  // one, exactly the levels between where the student is and wants to be.
  if (focus.length > 0) {
    const needed = new Set(focus.flatMap((t) => [t.id, ...allPrerequisites(subject, t)]))
    for (const topic of topics) if (!needed.has(topic.id)) problems.push(`${label}: unrelated ${topic.title}`)
    for (const topic of topics) {
      if (!focus.includes(topic) && topic.level < goal.startLevel) problems.push(`${label}: below start ${topic.title}`)
    }
  } else {
    const expected = subject.topics.filter((t) => t.level >= goal.startLevel && t.level <= target).map((t) => t.id)
    if ([...expected].sort().join() !== [...topicIds].sort().join()) problems.push(`${label}: wrong level range`)
  }

  // Every topic comes after the ones it builds on.
  topics.forEach((topic, i) => {
    for (const prerequisite of topic.prerequisites) {
      const at = topics.findIndex((t) => t.id === prerequisite)
      if (at > i) problems.push(`${label}: ${topic.title} before ${prerequisite}`)
    }
  })

  // Each step's resources are its topic's own, its purpose's picks for that
  // topic, or one or two from related topics in the same subject.
  const purposeTopicUrls = (topic: Topic) =>
    new Set((goal.purpose ? purposesFor(subject.id).find((p) => p.id === goal.purpose) : undefined)?.topicResources[topic.id]?.map((r) => r.url) ?? [])
  topicSteps.forEach((step, i) => {
    const topic = topics[i]
    const own = new Set(topic.resources.map((r) => r.url))
    const general = step.resources.filter((r) => !r.section)
    // All of the topic's own links are on the step: once, under the purpose's
    // heading if the purpose lists the same link.
    if ([...own].some((url) => !step.resources.some((r) => r.url === url))) problems.push(`${label}: ${topic.title} lost its own resources`)
    for (const r of general) if (!own.has(r.url)) problems.push(`${label}: ${topic.title} has a stray resource ${r.url}`)
    for (const r of step.resources.filter((r) => r.section === 'goal')) {
      if (!purposeTopicUrls(topic).has(r.url)) problems.push(`${label}: ${topic.title} has a goal resource from elsewhere`)
    }
    const related = step.resources.filter((r) => r.section === 'related')
    if (related.length > 2) problems.push(`${label}: ${topic.title} has ${related.length} related picks`)
    for (const r of related) {
      const neighbor = byTitle.get(r.note ?? '')
      if (!neighbor || neighbor === topic || !neighbor.resources.some((n) => n.url === r.url)) {
        problems.push(`${label}: ${topic.title} has a related pick not from its subject`)
      }
    }
    if (new Set(step.resources.map((r) => r.url)).size !== step.resources.length) problems.push(`${label}: ${topic.title} repeats a link`)
  })

  return problems
}

describe('every subject, every combination of the Goals page options', () => {
  it.each(GOALS)('$goal', ({ subjectId, goal, namesTopic }) => {
    const subject = SUBJECTS.find((s) => s.id === subjectId)!
    // The goal's words pick its subject, and the topic it names.
    expect(suggestSubject(goal)).toBe(subjectId)
    expect(findFocusTopics(subject, goal).map((t) => t.id)).toEqual(namesTopic ? [namesTopic] : [])

    const problems: string[] = []
    let roadmaps = 0
    for (const startLevel of LEVEL_VALUES) {
      for (const targetLevel of LEVEL_VALUES) {
        for (const categories of [undefined, ...categoriesOf(subject).map((c) => [c])]) {
          for (const purpose of [undefined, ...purposesFor(subjectId).map((p) => p.id)]) {
            const input: GoalInput = {
              statement: goal,
              subjectId,
              startLevel: startLevel as Level,
              targetLevel: targetLevel as Level,
              ...(categories ? { categories } : {}),
              ...(purpose ? { purpose } : {}),
            }
            problems.push(...problemsWith(input, subject))
            roadmaps++
          }
        }
      }
    }
    expect(roadmaps).toBeGreaterThanOrEqual(36)
    expect(problems.slice(0, 20)).toEqual([])
  })
})

// Regression (found by this test, 2026-11-15): a short keyword inside a longer
// one also counted, so "virtual memory" named Memory and caches too.
describe('a topic named by a longer phrase', () => {
  const topicIds = (subjectId: string, goal: string) =>
    findFocusTopics(SUBJECTS.find((s) => s.id === subjectId)!, goal).map((t) => t.id)

  it('names only the topic the whole phrase belongs to', () => {
    expect(topicIds('systems', 'Understand virtual memory')).toEqual(['sys-virtual-memory'])
    expect(topicIds('dsa', 'Learn binary search trees')).toEqual(['dsa-trees'])
  })

  it('still names both when the goal names both', () => {
    expect(topicIds('systems', 'Understand memory and virtual memory')).toEqual(['sys-memory', 'sys-virtual-memory'])
  })
})

// Regression (cold-user run, 2026-11-15): "design a database" didn't name the
// design topic unless the area was picked too.
describe('everyday wording for a topic', () => {
  it('names database design from "design a database"', () => {
    const databases = SUBJECTS.find((s) => s.id === 'databases')!
    expect(findFocusTopics(databases, 'Write SQL queries with joins and design a database').map((t) => t.id)).toEqual(['db-select', 'db-joins', 'db-design'])
  })
})
