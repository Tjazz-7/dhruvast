import { hashText } from '../fun/art'
import { FEED_TOPICS, type FeedItem, type FeedKind, type FeedTopic } from './videos'

// The algorithm. It runs entirely in the browser with no account or AI: each
// item gets a score from what the student has told it, and the highest scores
// come first. Every part of the score can be explained to them.

export const FOR_YOU = 'for-you'
export type FeedChoice = FeedTopic | typeof FOR_YOU

export type FeedProfile = {
  topic: FeedChoice
  liked: string[]
  hidden: string[]
  watched: string[]
}

export type FeedContext = {
  // Lowercase words from the student's goal and roadmap.
  roadmapText: string
  // The roadmap's step titles as written, to name the step an item connects to.
  roadmapSteps: string[]
  // Every resource link on the roadmap, so activities drawn from one are marked.
  roadmapUrls: string[]
  dayNumber: number
}

const WEIGHT = {
  roadmapMatch: 3,
  channelAffinity: 2.5,
  tagAffinity: 1.5,
  topicAffinity: 1.2,
  alreadyWatched: -8,
  dailyVariety: 1.5,
}
const LIKE = 1
const NOT_FOR_ME = -1.5
const MAX_AFFINITY = 3

type Affinities = { channels: Map<string, number>; tags: Map<string, number>; topics: Map<string, number> }

function learnedAffinities(profile: FeedProfile, library: FeedItem[]): Affinities {
  const affinities: Affinities = { channels: new Map(), tags: new Map(), topics: new Map() }
  const nudge = (map: Map<string, number>, key: string, amount: number) => map.set(key, (map.get(key) ?? 0) + amount)
  const learnFrom = (ids: string[], amount: number) => {
    for (const item of library) {
      if (!ids.includes(item.id)) continue
      nudge(affinities.channels, item.channel, amount)
      nudge(affinities.topics, item.topic, amount)
      for (const tag of item.tags) nudge(affinities.tags, tag, amount)
    }
  }
  learnFrom(profile.liked, LIKE)
  learnFrom(profile.hidden, NOT_FOR_ME)
  return affinities
}

const clampAffinity = (value: number) => Math.max(-MAX_AFFINITY, Math.min(MAX_AFFINITY, value))
const labelOf = (topic: FeedTopic) => FEED_TOPICS.find((t) => t.topic === topic)!.label

// Phrases whose words mean something else together: a "binary search" step
// isn't about binary numbers, and "machine learning" isn't about study tips.
// Found by checking every library step against the feed (2026-11-22).
const COMPOUNDS = [
  'binary search',
  'dynamic programming',
  'socket programming',
  'machine learning',
  'deep learning',
  'neural network',
  'neural networks',
  'deep network',
  'deep networks',
  'logic gate',
  'decisions and loops',
  'work s history',
]

// Matches whole words from their start, so "graph" doesn't match "paragraph".
// A word that's only part of one of the phrases above doesn't count, though
// the phrase itself still does.
function roadmapMentions(tag: string, roadmapText: string): boolean {
  let text = ` ${roadmapText} `
  for (const phrase of COMPOUNDS) {
    if (phrase !== tag && ` ${phrase} `.includes(` ${tag} `)) text = text.replaceAll(` ${phrase}`, ' ')
  }
  return text.includes(` ${tag}`)
}
export const toFeedWords = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, ' ')

// Names the step a tag matched, or the goal when no step title has it.
function roadmapReason(tag: string, context: FeedContext): string {
  const step = context.roadmapSteps.find((title) => roadmapMentions(tag, toFeedWords(title)))
  return step ? `Connected to “${step}” on your roadmap` : 'Connected to your goal'
}

type Scored = { item: FeedItem; score: number; reason: string }

function scoreItem(item: FeedItem, profile: FeedProfile, context: FeedContext, learned: Affinities): Scored {
  const roadmapTags = item.tags.filter((tag) => roadmapMentions(tag, context.roadmapText))
  const channelAffinity = clampAffinity(learned.channels.get(item.channel) ?? 0)
  const topicAffinity = clampAffinity(learned.topics.get(item.topic) ?? 0)
  const bestTag = [...item.tags].sort((a, b) => (learned.tags.get(b) ?? 0) - (learned.tags.get(a) ?? 0))[0]
  const tagAffinity = clampAffinity(item.tags.reduce((sum, tag) => sum + (learned.tags.get(tag) ?? 0), 0))
  const variety = (hashText(`${item.id}:${context.dayNumber}`) % 100) / 100

  const score =
    (roadmapTags.length > 0 ? WEIGHT.roadmapMatch : 0) +
    channelAffinity * WEIGHT.channelAffinity +
    tagAffinity * WEIGHT.tagAffinity +
    topicAffinity * WEIGHT.topicAffinity +
    (profile.watched.includes(item.id) ? WEIGHT.alreadyWatched : 0) +
    variety * WEIGHT.dailyVariety

  const reason =
    channelAffinity > 0
      ? `Because you liked ${item.channel}`
      : roadmapTags.length > 0
        ? roadmapReason(roadmapTags[0], context)
        : (learned.tags.get(bestTag) ?? 0) > 0
          ? `More on ${bestTag}`
          : topicAffinity > 0
            ? `More ${labelOf(item.topic)}`
            : labelOf(item.topic)
  return { item, score, reason }
}

export type RankedItem = FeedItem & { reason: string }

// Highest score first, but varied: the same channel doesn't appear twice in a
// row, and a format doesn't run three times in a row, when something else can
// go there. Keeps one favorite from taking over and mixes in shorts and facts.
function arrange(scored: Scored[], before: { channel: string; kind: FeedKind }[] = []): RankedItem[] {
  const remaining = [...scored].sort((a, b) => b.score - a.score || a.item.id.localeCompare(b.item.id))
  const ordered: Scored['item'][] = []
  const reasons = new Map(scored.map((entry) => [entry.item.id, entry.reason]))
  while (remaining.length > 0) {
    const recent = [...before, ...ordered].slice(-2)
    const lastChannel = recent[recent.length - 1]?.channel
    const tiredKind = recent.length === 2 && recent[0].kind === recent[1].kind ? recent[0].kind : undefined
    const fresh = remaining.findIndex((e) => e.item.channel !== lastChannel && e.item.kind !== tiredKind)
    const otherChannel = remaining.findIndex((e) => e.item.channel !== lastChannel)
    const [next] = remaining.splice(fresh >= 0 ? fresh : Math.max(0, otherChannel), 1)
    ordered.push(next.item)
  }
  return ordered.map((item) => ({ ...item, reason: reasons.get(item.id)! }))
}

export function rankFeed(library: FeedItem[], profile: FeedProfile, context: FeedContext): RankedItem[] {
  const learned = learnedAffinities(profile, library)
  const allowed = library.filter(
    (item) => (profile.topic === FOR_YOU || item.topic === profile.topic) && !profile.hidden.includes(item.id),
  )
  return arrange(allowed.map((item) => scoreItem(item, profile, context, learned)))
}

// After a like or "not for me", only the items still to come change, so what
// the student is looking at stays put while the rest of the feed adapts.
export function rerankAfter(
  library: FeedItem[],
  order: RankedItem[],
  afterIndex: number,
  profile: FeedProfile,
  context: FeedContext,
): RankedItem[] {
  const seen = order.slice(0, afterIndex + 1).filter((item) => !profile.hidden.includes(item.id))
  const learned = learnedAffinities(profile, library)
  const rest = order
    .slice(afterIndex + 1)
    .filter((item) => !profile.hidden.includes(item.id))
    .map((item) => scoreItem(item, profile, context, learned))
  return [...seen, ...arrange(rest, seen)]
}
