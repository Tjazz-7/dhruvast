import { describe, expect, it } from 'vitest'
import { isValidRoadmap, outgoingLinks } from '../roadmap/model'
import { groupByMode, modesOf, suggestedResource } from '../roadmap/modes'
import { normalizeUrl } from '../roadmap/url'
import {
  findSubject,
  goalFromStatement,
  planRoadmap,
  planTopics,
  selectTopics,
  suggestPurpose,
  suggestSubject,
} from './planner'
import { PURPOSES } from './purposes'
import { SUBJECTS, categoriesOf } from './subjects'

describe('suggestSubject', () => {
  it('matches a goal to the subject its words point to', () => {
    expect(suggestSubject('I want to ace data structures and interviews')).toBe('dsa')
    expect(suggestSubject('Build my own portfolio website with React')).toBe('web')
    expect(suggestSubject('Understand how neural networks and transformers work')).toBe('ml')
  })

  it('suggests nothing when no keywords match', () => {
    expect(suggestSubject('learn to bake bread')).toBeNull()
  })
})

describe('selectTopics', () => {
  it('always puts a topic after the topics it builds on', () => {
    for (const subject of SUBJECTS) {
      const ordered = selectTopics(subject, 1, 3)
      const position = new Map(ordered.map((t, i) => [t.id, i]))
      for (const topic of ordered) {
        for (const prerequisite of topic.prerequisites) {
          expect(position.get(prerequisite)!).toBeLessThan(position.get(topic.id)!)
        }
      }
    }
  })

  it('skips levels the student already knows', () => {
    const dsa = findSubject('dsa')!
    const topics = selectTopics(dsa, 2, 3)
    expect(topics.every((t) => t.level >= 2)).toBe(true)
    expect(topics.length).toBeGreaterThan(0)
  })
})

describe('goal wording shapes the roadmap', () => {
  const topicTitles = (statement: string) =>
    planTopics({ statement, subjectId: 'dsa', startLevel: 1, targetLevel: 2 }).topics.map((t) => t.title)

  // Regression: before topic keywords, all four of these produced the exact
  // same roadmap, and the graphs goal didn't include graphs at all.
  it('gives different goals in the same subject different roadmaps', () => {
    const roadmaps = [
      'I want to ace coding interviews',
      'I want to really understand graphs and shortest paths',
      'Help me get comfortable with recursion and trees',
      'I need hash tables for my exam',
    ].map((goal) => topicTitles(goal).join(' | '))
    expect(new Set(roadmaps).size).toBe(roadmaps.length)
  })

  it('includes a named topic beyond the target level, with what it needs first', () => {
    const titles = topicTitles('I want to really understand graphs and shortest paths')
    expect(titles).toContain('Graphs and traversal')
    expect(titles).toContain("Shortest paths: Dijkstra's algorithm")
    expect(titles).toContain('Trees and binary search trees')
    expect(titles).not.toContain('Hash tables')
  })

  it('treats prerequisites below the starting level as already known', () => {
    const { topics } = planTopics({
      statement: 'hash tables',
      subjectId: 'dsa',
      startLevel: 2,
      targetLevel: 2,
    })
    expect(topics.map((t) => t.title)).toEqual(['Hash tables'])
  })

  it('marks the topics the goal named as focus steps on the roadmap', () => {
    const roadmap = planRoadmap({ statement: 'hash tables', subjectId: 'dsa', startLevel: 1, targetLevel: 1 })
    const focus = roadmap.steps.filter((s) => s.focus).map((s) => s.title)
    expect(focus).toEqual(['Hash tables'])
  })

  it('lets a focus list replace keyword matching, for a future AI planner', () => {
    const { topics } = planTopics({
      statement: 'anything at all',
      subjectId: 'dsa',
      startLevel: 3,
      targetLevel: 3,
      focusTopicIds: ['dsa-dynamic-programming'],
    })
    expect(topics.map((t) => t.id)).toEqual(['dsa-dynamic-programming'])
  })
})

describe('planRoadmap', () => {
  it('ends at the student’s own goal, with a checkpoint loop after each level', () => {
    const roadmap = planRoadmap({
      statement: 'Feel confident with data structures',
      subjectId: 'dsa',
      startLevel: 1,
      targetLevel: 2,
    })
    const end = roadmap.steps.find((s) => s.kind === 'end')!
    expect(end.title).toBe('Feel confident with data structures')

    const checkpoints = roadmap.steps.filter((s) => s.kind === 'decision')
    expect(checkpoints).toHaveLength(2)
    for (const checkpoint of checkpoints) {
      const labels = outgoingLinks(roadmap, checkpoint.id).map((l) => l.label).sort()
      expect(labels).toEqual(['Not yet', 'Yes'])
      const review = roadmap.steps.find(
        (s) => s.id === outgoingLinks(roadmap, checkpoint.id).find((l) => l.label === 'Not yet')!.to,
      )!
      expect(outgoingLinks(roadmap, review.id)[0].to).toBe(checkpoint.id)
    }
  })

  it('copies each topic’s resources onto its step', () => {
    const roadmap = planRoadmap({ statement: '', subjectId: 'ml', startLevel: 3, targetLevel: 3 })
    const transformers = roadmap.steps.find((s) => s.title === 'Attention and transformers')!
    expect(transformers.resources[0].url).toBe('https://arxiv.org/abs/1706.03762')
  })
})

describe('goalFromStatement (rewriting the goal on the roadmap)', () => {
  const previous = { statement: 'old goal', subjectId: 'ml', startLevel: 2 as const, targetLevel: 3 as const }

  it('picks the subject the new words point to, keeping the previous levels', () => {
    expect(goalFromStatement('  understand graphs and shortest paths ', previous)).toEqual({
      statement: 'understand graphs and shortest paths',
      subjectId: 'dsa',
      startLevel: 2,
      targetLevel: 3,
    })
  })

  // Changed 2026-11-10: falling back to the previous subject also turned
  // "learn SQL" into a rebuilt roadmap of the old subject. Words that name no
  // subject now just rename the goal, and the steps stay.
  it('offers no rebuild when the new words don’t name a subject', () => {
    expect(goalFromStatement('get much better at this', previous)).toBeNull()
  })

  it('returns nothing to rebuild from when nothing fits', () => {
    expect(goalFromStatement('learn to bake bread', null)).toBeNull()
    expect(goalFromStatement('   ', previous)).toBeNull()
  })

  it('starts a hand-built roadmap at the usual levels', () => {
    expect(goalFromStatement('learn React', null)).toMatchObject({ subjectId: 'web', startLevel: 1, targetLevel: 2 })
  })
})

describe('topic categories', () => {
  it('makes a chosen category’s topics the focus, with what they need first', () => {
    const { topics, focusIds } = planTopics({
      statement: '',
      subjectId: 'dsa',
      startLevel: 1,
      targetLevel: 1,
      categories: ['Data structures'],
    })
    expect([...focusIds].sort()).toEqual(['dsa-arrays-lists', 'dsa-hashing', 'dsa-trees'])
    expect(topics.map((t) => t.id)).toContain('dsa-binary-search')
    expect(topics.map((t) => t.id)).not.toContain('dsa-sorting')
  })

  it('combines categories with topics the goal names', () => {
    const { focusIds } = planTopics({
      statement: 'dynamic programming',
      subjectId: 'dsa',
      startLevel: 1,
      targetLevel: 1,
      categories: ['Graph algorithms'],
    })
    expect([...focusIds].sort()).toEqual(['dsa-dynamic-programming', 'dsa-graphs', 'dsa-shortest-paths'])
  })

  it('every subject has a handful of categories, each with topics', () => {
    for (const subject of SUBJECTS) {
      const categories = categoriesOf(subject)
      expect(categories.length).toBeGreaterThanOrEqual(3)
      for (const category of categories) {
        expect(subject.topics.some((t) => t.category === category)).toBe(true)
      }
    }
  })

  it('carries categories into a rewritten goal only within the same subject', () => {
    const previous = { statement: 'x', subjectId: 'dsa', startLevel: 1 as const, targetLevel: 2 as const, categories: ['Data structures'] }
    expect(goalFromStatement('get better at algorithms', previous)?.categories).toEqual(['Data structures'])
    expect(goalFromStatement('learn React', previous)?.categories).toBeUndefined()
  })
})

describe('what the goal is for', () => {
  const interviewGoal = {
    statement: 'I want to prepare for DSA interview',
    subjectId: 'dsa',
    startLevel: 1 as const,
    targetLevel: 2 as const,
  }

  it('reads the purpose from the goal’s wording, only where the subject has something for it', () => {
    expect(suggestPurpose('I want to prepare for DSA interview', 'dsa')).toBe('interview')
    expect(suggestPurpose('grind leetcode before my internship', 'dsa')).toBe('interview')
    expect(suggestPurpose('pass my algorithms midterm', 'dsa')).toBe('exam')
    expect(suggestPurpose('build a portfolio website', 'web')).toBe('build')
    expect(suggestPurpose('understand recursion', 'dsa')).toBeNull()
    // No interview material for web yet, so it isn't offered there.
    expect(suggestPurpose('frontend interviews', 'web')).toBeNull()
  })

  // Regression: "prepare for DSA interview" used to get the same textbook-only
  // resources as any other DSA goal.
  it('puts interview resources first on each step, keeping the general ones', () => {
    const roadmap = planRoadmap({ ...interviewGoal, purpose: 'interview' })
    const hashing = roadmap.steps.find((s) => s.title === 'Hash tables')!
    const sections = hashing.resources.map((r) => r.section ?? 'general')
    expect(sections.slice(0, 3)).toEqual(['goal', 'goal', 'goal'])
    expect(hashing.resources.filter((r) => r.section === 'goal').map((r) => r.title)).toEqual([
      'Hash tables in interviews — Tech Interview Handbook',
      'Practice: Contains Duplicate — NeetCode',
      'Practice: Two Sum — NeetCode',
    ])
    expect(hashing.resources.filter((r) => r.section === 'goal').every((r) => r.note === 'For interview prep')).toBe(true)
    const general = hashing.resources.filter((r) => !r.section)
    expect(general.map((r) => r.url)).toEqual(
      findSubject('dsa')!.topics.find((t) => t.id === 'dsa-hashing')!.resources.map((r) => r.url),
    )
  })

  it('adds interview steps after Start and just before the goal', () => {
    const roadmap = planRoadmap({ ...interviewGoal, purpose: 'interview' })
    expect(isValidRoadmap(roadmap)).toBe(true)
    const start = roadmap.steps.find((s) => s.kind === 'start')!
    const end = roadmap.steps.find((s) => s.kind === 'end')!
    const first = roadmap.steps.find((s) => s.id === outgoingLinks(roadmap, start.id)[0].to)!
    expect(first.title).toBe('How coding interviews work')
    const intoEnd = roadmap.links.find((l) => l.to === end.id)!
    expect(roadmap.steps.find((s) => s.id === intoEnd.from)!.title).toBe('Timed practice and mock interviews')
  })

  it('changes nothing about resources or steps without a purpose', () => {
    const roadmap = planRoadmap(interviewGoal)
    expect(roadmap.steps.some((s) => s.resources.some((r) => r.section === 'goal'))).toBe(false)
    expect(roadmap.steps.map((s) => s.title)).not.toContain('How coding interviews work')
  })

  it('ignores a purpose that has nothing for the subject', () => {
    const roadmap = planRoadmap({ statement: '', subjectId: 'web', startLevel: 1, targetLevel: 1, purpose: 'interview' })
    expect(roadmap.steps.some((s) => s.resources.some((r) => r.section === 'goal'))).toBe(false)
  })

  it('carries the purpose into a rewritten goal, and lets new words change it', () => {
    const previous = { ...interviewGoal, purpose: 'interview' as const }
    expect(goalFromStatement('get much better at graphs', previous)?.purpose).toBe('interview')
    expect(goalFromStatement('ace my algorithms midterm', previous)?.purpose).toBe('exam')
    expect(goalFromStatement('learn React', previous)?.purpose).toBeUndefined()
  })
})

describe('goals students actually write', () => {
  // Each goal, the subject and purpose it should get, and a topic it should
  // focus on (or null when it names none). Found by running these through the
  // planner; the misses became fixes.
  const cases: [string, string, string | null, string | null][] = [
    ['I want to prepare for DSA interview', 'dsa', 'interview', null],
    ['I want to do well in competitive programming contests like Codeforces and ICPC', 'dsa', 'compete', null],
    ['prepare for the USACO competition', 'dsa', 'compete', null],
    ['pass my data structures final exam', 'dsa', 'exam', null],
    ['ace my algorithms midterm next week', 'dsa', 'exam', null],
    ['I want to understand how Google Maps finds the shortest route', 'dsa', null, 'dsa-shortest-paths'],
    ['make a personal website to show my projects', 'web', 'build', null],
    ['build a to-do app with React', 'web', 'build', 'web-react'],
    ['just curious about how the internet works', 'web', null, 'web-how-it-works'],
    ['train a model to classify images of handwritten digits', 'ml', 'build', 'ml-deep-learning'],
    ['build a chatbot using transformers', 'ml', 'build', 'ml-transformers'],
    ['enter a Kaggle competition', 'ml', 'compete', null],
    ['I want to read and understand machine learning research papers', 'ml', 'research', null],
  ]

  it.each(cases)('“%s”', (statement, subjectId, purpose, focusTopic) => {
    expect(suggestSubject(statement)).toBe(subjectId)
    expect(suggestPurpose(statement, subjectId)).toBe(purpose)
    const { focusIds } = planTopics({ statement, subjectId, startLevel: 1, targetLevel: 2 })
    if (focusTopic) expect([...focusIds]).toContain(focusTopic)
    if (purpose) {
      const roadmap = planRoadmap({ statement, subjectId, startLevel: 1, targetLevel: 2, purpose: purpose as never })
      expect(roadmap.steps.some((s) => s.resources.some((r) => r.section === 'goal'))).toBe(true)
    }
  })

  it('says so when no subject in the library fits', () => {
    for (const statement of ['learn to make games', 'build an iPhone app']) {
      expect(suggestSubject(statement)).toBeNull()
    }
  })
})

describe('related resources', () => {
  it('gives every topic step one or two picks from neighboring topics, never repeating a link', () => {
    for (const subject of SUBJECTS) {
      const roadmap = planRoadmap({ statement: '', subjectId: subject.id, startLevel: 1, targetLevel: 3 })
      for (const step of roadmap.steps.filter((s) => subject.topics.some((t) => t.title === s.title))) {
        const related = step.resources.filter((r) => r.section === 'related')
        expect([step.title, related.length >= 1 && related.length <= 2]).toEqual([step.title, true])
        expect(new Set(step.resources.map((r) => r.url)).size).toBe(step.resources.length)
        for (const r of related) expect(subject.topics.map((t) => t.title)).toContain(r.note)
      }
    }
  })

  it('prefers topics that aren’t already on the roadmap', () => {
    const roadmap = planRoadmap({ statement: 'hash tables', subjectId: 'dsa', startLevel: 2, targetLevel: 2 })
    const hashing = roadmap.steps.find((s) => s.title === 'Hash tables')!
    const notes = hashing.resources.filter((r) => r.section === 'related').map((r) => r.note)
    expect(notes.length).toBeGreaterThan(0)
    expect(notes).not.toContain('Hash tables')
  })
})

describe('ways in to every topic', () => {
  // The owner asked for resources that suit students who learn in different ways:
  // every topic should offer more than one kind (read, watch, try, course).
  it('gives every topic at least two different modes', () => {
    const thin = SUBJECTS.flatMap((s) => s.topics)
      .filter((topic) => modesOf(topic.resources).length < 2)
      .map((topic) => topic.title)
    expect(thin).toEqual([])
  })

  it('has something to watch and something to try in every subject', () => {
    for (const subject of SUBJECTS) {
      const modes = new Set(subject.topics.flatMap((t) => modesOf(t.resources)))
      expect([subject.title, modes.has('watch'), modes.has('try')]).toEqual([subject.title, true, true])
    }
  })

  it('puts the preferred mode first and leaves out empty groups', () => {
    const resources = [
      { kind: 'book' as const },
      { kind: 'video' as const },
      { kind: 'interactive' as const },
    ]
    expect(groupByMode(resources, 'try').map((g) => g.mode)).toEqual(['try', 'read', 'watch'])
    expect(groupByMode(resources, null).map((g) => g.mode)).toEqual(['read', 'watch', 'try'])
  })

  it('suggests a purpose pick first, in the preferred mode when the step has one', () => {
    const resources = [
      { kind: 'book' as const, title: 'general book' },
      { kind: 'video' as const, title: 'general video' },
      { kind: 'article' as const, section: 'goal' as const, title: 'goal article' },
      { kind: 'interactive' as const, section: 'related' as const, title: 'related demo' },
    ]
    expect(suggestedResource(resources, null)?.title).toBe('goal article')
    expect(suggestedResource(resources, 'watch')?.title).toBe('general video')
    // No preferred-mode resource on the step: fall back to the usual order.
    expect(suggestedResource(resources, 'course')?.title).toBe('goal article')
    expect(suggestedResource([], 'read')).toBeNull()
  })
})

describe('library data', () => {
  it('purpose resources point at real topics and subjects, with valid, formal links', () => {
    const topicIds = new Set(SUBJECTS.flatMap((s) => s.topics.map((t) => t.id)))
    for (const purpose of PURPOSES) {
      for (const [topicId, resources] of Object.entries(purpose.topicResources)) {
        expect([purpose.id, topicId, topicIds.has(topicId)]).toEqual([purpose.id, topicId, true])
        for (const r of resources) expect(normalizeUrl(r.url)).not.toBeNull()
      }
      for (const subjectId of Object.keys(purpose.steps)) {
        expect(SUBJECTS.map((s) => s.id)).toContain(subjectId)
      }
      const stepResources = Object.values(purpose.steps).flatMap((s) =>
        [...(s.before ?? []), ...(s.after ?? [])].flatMap((x) => x.resources),
      )
      for (const r of [...Object.values(purpose.topicResources).flat(), ...stepResources]) {
        expect(normalizeUrl(r.url)).not.toBeNull()
        expect(r.url).not.toContain('wikipedia.org')
      }
    }
  })

  it('has only valid web links, real prerequisites, and no topic depending on a harder one', () => {
    for (const subject of SUBJECTS) {
      const byId = new Map(subject.topics.map((t) => [t.id, t]))
      for (const topic of subject.topics) {
        expect(topic.resources.length).toBeGreaterThan(0)
        for (const resource of topic.resources) {
          expect(normalizeUrl(resource.url)).not.toBeNull()
          // Resources come from formal sources, not encyclopedias.
          expect(resource.url).not.toContain('wikipedia.org')
        }
        for (const prerequisite of topic.prerequisites) {
          expect(byId.has(prerequisite)).toBe(true)
          expect(byId.get(prerequisite)!.level).toBeLessThanOrEqual(topic.level)
        }
      }
    }
  })
})
