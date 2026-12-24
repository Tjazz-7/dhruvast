import {
  makeLink,
  makeStep,
  newId,
  type Roadmap,
  type RoadmapLink,
  type Resource,
  type RoadmapStep,
} from '../roadmap/model'
import { goalSearches, goalSpecifics, libraryMatches } from './goalSpecifics'
import { findPurpose, purposesFor, type Purpose, type PurposeId, type PurposeStep } from './purposes'
import { SUBJECTS, categoriesOf, type LibraryResource, type Level, type Subject, type Topic } from './subjects'

export const LEVELS: { value: Level; now: string; target: string; name: string }[] = [
  { value: 1, now: 'New to it', target: 'The foundations', name: 'foundations' },
  { value: 2, now: 'I know the basics', target: 'The core ideas', name: 'core ideas' },
  { value: 3, now: 'Comfortable with the core', target: 'Advanced topics', name: 'advanced topics' },
]

// Everything the planner needs to know about a goal. Today the student fills
// it in on the Goals page and focus topics are found by keyword; later an AI
// could fill in subjectId and focusTopicIds from the student's own words, and
// nothing downstream would need to change.
export type GoalInput = {
  statement: string
  subjectId: string
  startLevel: Level
  targetLevel: Level
  focusTopicIds?: string[]
  // Topic categories the student picked to narrow the roadmap.
  categories?: string[]
  // Why they're learning it (interviews, an exam, building something), which
  // puts resources for that purpose first on each step.
  purpose?: PurposeId
  // True when the student chose the subject themselves rather than the goal's
  // wording choosing it. Recorded, not guessed: guessing read a DSA roadmap
  // built by an old bug for "learn SQL" as a deliberate choice.
  subjectChosen?: boolean
}

export function findSubject(subjectId: string): Subject | undefined {
  return SUBJECTS.find((subject) => subject.id === subjectId)
}

function normalizeText(text: string): string {
  return ` ${text.toLowerCase().replace(/[^a-z0-9+.\s-]/g, ' ').replace(/\s+/g, ' ')} `
}

function mentions(normalizedText: string, keyword: string): boolean {
  return normalizedText.includes(` ${keyword} `)
}

// Words that say why someone is studying more than what. They still point to
// Data Structures, where interview prep lives, but count for half, so a goal
// that also names a subject goes there: "ace my SQL interview" is Databases.
const PURPOSE_WORDS = new Set(['interview', 'interviews', 'efficient'])
const keywordWeight = (keyword: string) => (PURPOSE_WORDS.has(keyword) ? 0.5 : 1)

// Picks the subject whose words appear most often in the student's goal:
// the subject's own keywords, and the keywords of the topics inside it, so a
// goal that only names a topic ("linear regression") still finds its subject.
export function suggestSubject(statement: string): string | null {
  const text = normalizeText(statement)
  let best: { id: string; score: number } | null = null
  for (const subject of SUBJECTS) {
    const score =
      subject.keywords.filter((keyword) => mentions(text, keyword)).reduce((sum, keyword) => sum + keywordWeight(keyword), 0) +
      findFocusTopics(subject, statement).length
    if (score > 0 && (!best || score > best.score)) best = { id: subject.id, score }
  }
  return best?.id ?? null
}

// Picks the purpose whose keywords appear most often in the goal, among the
// purposes that have something to offer for this subject.
export function suggestPurpose(statement: string, subjectId: string): PurposeId | null {
  const text = normalizeText(statement)
  let best: { id: PurposeId; score: number } | null = null
  for (const purpose of purposesFor(subjectId)) {
    const score = purpose.keywords.filter((keyword) => mentions(text, keyword)).length
    if (score > 0 && (!best || score > best.score)) best = { id: purpose.id, score }
  }
  return best?.id ?? null
}

// Turns a goal rewritten on the roadmap into the same goal the Goals page
// would build from: the subject its words point to, and the previous goal's
// levels. Null when nothing in the library fits, so there's nothing to rebuild
// from. The previous subject is no fallback: "learn SQL" after a Data
// Structures goal used to rebuild a Data Structures roadmap titled "learn SQL".
export function goalFromStatement(statement: string, previous: GoalInput | null): GoalInput | null {
  const trimmed = statement.trim()
  if (!trimmed) return null
  const subjectId = suggestSubject(trimmed)
  if (!subjectId || !findSubject(subjectId)) return null
  const sameSubject = previous?.subjectId === subjectId
  // New words that name a purpose win; otherwise the previous purpose stays.
  const purpose = suggestPurpose(trimmed, subjectId) ?? (sameSubject ? previous?.purpose : undefined)
  return {
    statement: trimmed,
    subjectId,
    startLevel: previous?.startLevel ?? 1,
    targetLevel: previous?.targetLevel ?? 2,
    // Categories belong to a subject, so they only carry over within it.
    ...(sameSubject && previous?.categories?.length ? { categories: previous.categories } : {}),
    ...(purpose ? { purpose } : {}),
  }
}

// The topics a goal names outright ("graphs", "hash tables"), in library order.
// A keyword only counts if it isn't just part of a longer keyword the goal
// also matches: "virtual memory" names Virtual memory, not Memory and caches,
// and "binary search tree" names Trees, not Binary search.
export function findFocusTopics(subject: Subject, statement: string): Topic[] {
  const text = normalizeText(statement)
  const matched = [...new Set(subject.topics.flatMap((topic) => topic.keywords.filter((k) => mentions(text, k))))]
  // The goal with every longer matched phrase containing this keyword taken
  // out, so the keyword only counts where it also appears on its own.
  const onItsOwn = (keyword: string) => {
    let rest = text
    for (const other of matched) {
      if (other.length > keyword.length && mentions(` ${other} `, keyword)) rest = rest.replaceAll(` ${other} `, '  ')
    }
    return mentions(rest, keyword)
  }
  return subject.topics.filter((topic) => topic.keywords.some((keyword) => onItsOwn(keyword)))
}

// What the roadmap is built around: topics the goal names (or that a future AI
// picked), plus every topic in the categories the student chose, from their
// starting level up.
function focusIdsFor(subject: Subject, goal: GoalInput): Set<string> {
  const named = goal.focusTopicIds ?? findFocusTopics(subject, goal.statement).map((t) => t.id)
  const chosen = new Set(goal.categories ?? [])
  const fromCategories = subject.topics
    .filter((topic) => chosen.has(topic.category) && topic.level >= goal.startLevel)
    .map((topic) => topic.id)
  return new Set([...named, ...fromCategories])
}

// Which topics the roadmap covers, ordered so every topic comes after the
// topics it builds on.
//  - If the goal names specific topics, cover those plus every prerequisite
//    they need — even past the chosen target level, since the student asked.
//  - Otherwise cover everything between where they are and where they want
//    to be.
// Either way, prerequisites below the student's starting level are treated
// as already known.
export function selectTopics(
  subject: Subject,
  startLevel: Level,
  targetLevel: Level,
  focusIds: Set<string> = new Set(),
): Topic[] {
  const byId = new Map(subject.topics.map((t) => [t.id, t]))
  const chosenIds = new Set<string>()

  if (focusIds.size > 0) {
    const include = (id: string, isFocus: boolean) => {
      const topic = byId.get(id)
      if (!topic || chosenIds.has(id) || (!isFocus && topic.level < startLevel)) return
      chosenIds.add(id)
      for (const prerequisiteId of topic.prerequisites) include(prerequisiteId, false)
    }
    for (const id of focusIds) include(id, true)
  } else {
    for (const topic of subject.topics) {
      if (topic.level >= startLevel && topic.level <= targetLevel) chosenIds.add(topic.id)
    }
  }

  const ordered: Topic[] = []
  const placed = new Set<string>()
  const place = (topic: Topic) => {
    if (placed.has(topic.id)) return
    placed.add(topic.id)
    for (const prerequisiteId of topic.prerequisites) {
      if (chosenIds.has(prerequisiteId)) place(byId.get(prerequisiteId)!)
    }
    ordered.push(topic)
  }
  for (const level of [1, 2, 3] as Level[]) {
    for (const topic of subject.topics) {
      if (topic.level === level && chosenIds.has(topic.id)) place(topic)
    }
  }
  return ordered
}

// The topics a goal will produce, with which ones the goal asked for — what
// the Goals page previews and what planRoadmap builds.
export function planTopics(goal: GoalInput): { topics: Topic[]; focusIds: Set<string> } {
  const subject = findSubject(goal.subjectId)
  if (!subject) throw new Error(`Unknown subject: ${goal.subjectId}`)
  const focusIds = focusIdsFor(subject, goal)
  const targetLevel = Math.max(goal.startLevel, goal.targetLevel) as Level
  return { topics: selectTopics(subject, goal.startLevel, targetLevel, focusIds), focusIds }
}

// The purpose a goal is built for, if that purpose has anything for its subject.
export function purposeOf(goal: GoalInput): Purpose | undefined {
  const purpose = findPurpose(goal.purpose)
  return purpose && purposesFor(goal.subjectId).includes(purpose) ? purpose : undefined
}

// The steps a goal's purpose adds before the topics and just before the goal.
export function purposeSteps(goal: GoalInput): { before: PurposeStep[]; after: PurposeStep[] } {
  const steps = purposeOf(goal)?.steps[goal.subjectId]
  return { before: steps?.before ?? [], after: steps?.after ?? [] }
}

const toResource = (resource: LibraryResource, extra: Pick<Resource, 'section' | 'note'> = {}): Resource => ({
  ...resource,
  ...extra,
  id: newId(),
})

const MAX_RELATED = 2

// One or two resources from the topics next door, for a student who wants to
// look a little beyond the step: first what this topic leads to that isn't
// already on the roadmap, then its neighbors in the same area, then what it
// leads to later on the roadmap, then same-area neighbors on the roadmap, and
// last what it builds on.
export function relatedTopics(subject: Subject, topic: Topic, onRoadmap: Set<string>): Topic[] {
  const others = subject.topics.filter((t) => t.id !== topic.id)
  const leadsTo = others.filter((t) => t.prerequisites.includes(topic.id))
  const sameArea = others.filter((t) => t.category === topic.category)
  const candidates = [
    ...leadsTo.filter((t) => !onRoadmap.has(t.id)),
    ...sameArea.filter((t) => !onRoadmap.has(t.id)),
    ...leadsTo.filter((t) => onRoadmap.has(t.id)),
    ...sameArea.filter((t) => onRoadmap.has(t.id)),
    ...others.filter((t) => topic.prerequisites.includes(t.id)),
  ]
  return [...new Set(candidates)].slice(0, MAX_RELATED)
}

function stepFromTopic(
  subject: Subject,
  topic: Topic,
  isFocus: boolean,
  purpose: Purpose | undefined,
  onRoadmap: Set<string>,
): RoadmapStep {
  const step = makeStep('step', topic.title, topic.summary)
  const forGoal = (purpose?.topicResources[topic.id] ?? []).map((r) =>
    toResource(r, { section: 'goal', note: purpose!.label }),
  )
  // A link the purpose already lists isn't repeated among the general ones.
  const goalUrls = new Set(forGoal.map((r) => r.url))
  const general = topic.resources.filter((r) => !goalUrls.has(r.url)).map((r) => toResource(r))
  const seen = new Set([...forGoal, ...general].map((r) => r.url))
  const related = relatedTopics(subject, topic, onRoadmap).flatMap((neighbor) => {
    const pick = neighbor.resources.find((r) => !seen.has(r.url))
    if (!pick) return []
    seen.add(pick.url)
    return [toResource(pick, { section: 'related', note: neighbor.title })]
  })
  step.resources = [...forGoal, ...general, ...related]
  if (isFocus) step.focus = true
  return step
}

function stepFromPurpose(template: PurposeStep, purpose: Purpose): RoadmapStep {
  const step = makeStep('step', template.title, template.summary)
  step.resources = template.resources.map((r) => toResource(r, { section: 'goal', note: purpose.label }))
  return step
}

// The last step before the goal, for what the goal asks beyond its subject
// ("learn ML for medical imaging" → medical imaging): library topics from any
// subject that name it, then searches of trusted course sites. Null when the
// subject's steps already cover everything the goal says.
export function goalStep(goal: GoalInput, onRoadmap: Set<string>): RoadmapStep | null {
  const subject = findSubject(goal.subjectId)
  const specifics = subject ? goalSpecifics(goal.statement, subject) : null
  if (!subject || !specifics) return null
  const matches = libraryMatches(specifics, onRoadmap)
  const step = makeStep(
    'step',
    `For your goal: ${specifics}`,
    `Your goal also mentions “${specifics}”, which the steps before this don’t cover. ` +
      (matches.length > 0 ? 'Dhruvast found related topics in its library, and ' : 'Dhruvast has nothing hand-picked on it yet, so ') +
      'here are searches of trusted course sites to take it further. Searches aren’t hand-picked, so judge what you find.',
  )
  step.resources = [
    ...matches.map(({ topic, resource }) => toResource(resource, { section: 'related', note: topic.title })),
    ...goalSearches(specifics, subject).map((r) => toResource(r)),
  ]
  step.focus = true
  return step
}

// Topics in order, with a checkpoint after each level: "Yes" moves on, "Not
// yet" sends the student to review that level and then ask again — check
// mastery before moving on, rather than just reaching the end of a list.
export function planRoadmap(goal: GoalInput): Roadmap {
  const subject = findSubject(goal.subjectId)!
  const { topics, focusIds } = planTopics(goal)
  const purpose = purposeOf(goal)
  const extraSteps = purposeSteps(goal)
  const onRoadmap = new Set(topics.map((t) => t.id))
  const targetLevel = Math.max(goal.startLevel, goal.targetLevel) as Level

  const target = LEVELS.find((l) => l.value === targetLevel)!
  const start = makeStep('start', 'Start here')
  const end = makeStep('end', goal.statement.trim() || `${subject.title}: ${target.name}`)
  const steps: RoadmapStep[] = [start]
  const links: RoadmapLink[] = []
  let previous = start
  // Leaving a checkpoint forward is always its "Yes" branch.
  const linkFromPrevious = (to: RoadmapStep) =>
    links.push(makeLink(previous.id, to.id, previous.kind === 'decision' ? 'Yes' : ''))

  for (const template of extraSteps.before) {
    const step = stepFromPurpose(template, purpose!)
    steps.push(step)
    linkFromPrevious(step)
    previous = step
  }

  // Every level that has topics, which can go past the target when the goal
  // names an advanced topic.
  for (const level of LEVELS) {
    const levelTopics = topics.filter((t) => t.level === level.value)
    if (levelTopics.length === 0) continue

    for (const topic of levelTopics) {
      const step = stepFromTopic(subject, topic, focusIds.has(topic.id), purpose, onRoadmap)
      steps.push(step)
      linkFromPrevious(step)
      previous = step
    }

    const checkpoint = makeStep('decision', `Comfortable with the ${level.name}?`)
    const review = makeStep(
      'step',
      `Review the ${level.name}`,
      'Go back over this level’s resources, then try explaining each idea in your own words without looking. Recalling it, not rereading it, is what makes it stick.',
    )
    steps.push(checkpoint, review)
    links.push(makeLink(previous.id, checkpoint.id))
    links.push(makeLink(checkpoint.id, review.id, 'Not yet'))
    links.push(makeLink(review.id, checkpoint.id))
    previous = checkpoint
  }

  for (const template of extraSteps.after) {
    const step = stepFromPurpose(template, purpose!)
    steps.push(step)
    linkFromPrevious(step)
    previous = step
  }

  const forGoal = goalStep(goal, onRoadmap)
  if (forGoal) {
    steps.push(forGoal)
    linkFromPrevious(forGoal)
    previous = forGoal
  }

  steps.push(end)
  linkFromPrevious(end)
  return { steps, links }
}

const GOAL_STORAGE_KEY = 'pathfinder-goal'

const isLevel = (value: unknown): value is Level => value === 1 || value === 2 || value === 3

// A saved goal is only trusted if it still points at a real subject and real
// levels; anything else (hand-edited, or from an older version) is ignored.
export function loadGoal(): GoalInput | null {
  try {
    const raw = localStorage.getItem(GOAL_STORAGE_KEY)
    if (!raw) return null
    const goal = JSON.parse(raw) as GoalInput
    const valid =
      typeof goal === 'object' &&
      goal !== null &&
      typeof goal.statement === 'string' &&
      typeof goal.subjectId === 'string' &&
      findSubject(goal.subjectId) !== undefined &&
      isLevel(goal.startLevel) &&
      isLevel(goal.targetLevel)
    if (!valid) return null
    // Keep only categories this subject actually has; older saved goals have none.
    const known = new Set(categoriesOf(findSubject(goal.subjectId)!))
    const categories = Array.isArray(goal.categories)
      ? goal.categories.filter((c): c is string => typeof c === 'string' && known.has(c))
      : []
    // Likewise only a purpose that has something for this subject.
    const purpose = purposesFor(goal.subjectId).find((p) => p.id === goal.purpose)?.id
    return {
      statement: goal.statement,
      subjectId: goal.subjectId,
      startLevel: goal.startLevel,
      targetLevel: goal.targetLevel,
      ...(categories.length > 0 ? { categories } : {}),
      ...(purpose ? { purpose } : {}),
      ...(goal.subjectChosen === true ? { subjectChosen: true } : {}),
    }
  } catch {
    return null
  }
}

export function saveGoal(goal: GoalInput) {
  try {
    localStorage.setItem(GOAL_STORAGE_KEY, JSON.stringify(goal))
  } catch {
    // Storage unavailable: the roadmap still gets created for this visit.
  }
}

// For a roadmap the student builds themselves, which has no library subject.
export function clearGoal() {
  try {
    localStorage.removeItem(GOAL_STORAGE_KEY)
  } catch {
    // Storage unavailable: nothing was saved to clear.
  }
}
