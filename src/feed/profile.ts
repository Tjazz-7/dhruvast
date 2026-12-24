import { loadGoal } from '../library/planner'
import { loadRoadmap, topicSteps } from '../roadmap/model'
import { readJson, writeJson } from '../study/sessions'
import { FEED_ITEMS } from './library'
import { FOR_YOU, toFeedWords, type FeedChoice, type FeedContext, type FeedProfile } from './rank'
import { FEED_TOPICS } from './videos'

const PROFILE_KEY = 'pathfinder-feed'

const knownItem = (value: unknown): value is string => FEED_ITEMS.some((item) => item.id === value)
const knownChoice = (value: unknown): value is FeedChoice =>
  value === FOR_YOU || FEED_TOPICS.some((t) => t.topic === value)
const knownItems = (value: unknown): string[] => (Array.isArray(value) ? [...new Set(value.filter(knownItem))] : [])

export const EMPTY_PROFILE: FeedProfile = { topic: FOR_YOU, liked: [], hidden: [], watched: [] }

export function loadFeedProfile(): FeedProfile {
  const data = readJson(PROFILE_KEY) as Partial<FeedProfile> | null
  if (typeof data !== 'object' || data === null) return EMPTY_PROFILE
  return {
    topic: knownChoice(data.topic) ? data.topic : FOR_YOU,
    liked: knownItems(data.liked),
    hidden: knownItems(data.hidden),
    watched: knownItems(data.watched),
  }
}

export function saveFeedProfile(profile: FeedProfile) {
  writeJson(PROFILE_KEY, profile)
}

export function currentFeedContext(): FeedContext {
  const roadmap = loadRoadmap()
  const roadmapSteps = roadmap ? topicSteps(roadmap).map((step) => step.title) : []
  return {
    roadmapText: toFeedWords([loadGoal()?.statement ?? '', ...roadmapSteps].join(' ')),
    roadmapSteps,
    roadmapUrls: roadmap ? roadmap.steps.flatMap((step) => step.resources.map((resource) => resource.url)) : [],
    dayNumber: Math.floor(Date.now() / 86_400_000),
  }
}

// What the Feed says after “Not for me”. A title that ends in its own
// punctuation isn't given a second full stop (cold-user test, 2026-11-29).
export function removedNotice(title: string): string {
  return `Removed “${title}”${/[.!?]$/.test(title) ? '' : '.'} You’ll see less like it.`
}
