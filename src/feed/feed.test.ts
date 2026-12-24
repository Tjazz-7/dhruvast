// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { SUBJECTS } from '../library/subjects'
import { FEED_FACTS } from './facts'
import { FEED_ITEMS } from './library'
import { loadFeedProfile, removedNotice, saveFeedProfile } from './profile'
import { FOR_YOU, rankFeed, rerankAfter, toFeedWords, type FeedContext, type FeedProfile } from './rank'
import { FEED_TOPICS, FEED_VIDEOS, type FeedItem, type FeedKind, type FeedTopic } from './videos'

const context: FeedContext = { roadmapText: '', roadmapSteps: [], roadmapUrls: [], dayNumber: 100 }
const profile = (overrides: Partial<FeedProfile> = {}): FeedProfile => ({
  topic: FOR_YOU,
  liked: [],
  hidden: [],
  watched: [],
  ...overrides,
})
const positionOf = (ranked: { id: string }[], id: string) => ranked.findIndex((v) => v.id === id)

// A small library where each item's place is easy to reason about.
const v = (id: string, channel: string, tags: string[] = [], topic: FeedTopic = 'math', kind: FeedKind = 'long'): FeedItem => ({
  id,
  kind,
  title: id,
  channel,
  topic,
  tags,
})

describe('the library', () => {
  it('has unique ids and complete details', () => {
    expect(new Set(FEED_ITEMS.map((item) => item.id)).size).toBe(FEED_ITEMS.length)
    for (const item of FEED_ITEMS) {
      expect(item.title.length).toBeGreaterThan(0)
      expect(item.channel.length).toBeGreaterThan(0)
      expect(item.tags.length).toBeGreaterThan(0)
    }
    for (const video of FEED_VIDEOS) expect(video.id).toMatch(/^[\w-]{11}$/)
  })

  // Regression: an activity and a fact once shared a title, so removing one
  // with Not for me left its twin in view, as if the button had done nothing.
  it('gives every item its own title', () => {
    const titles = FEED_ITEMS.map((item) => item.title.toLowerCase())
    expect(titles.filter((title, i) => titles.indexOf(title) !== i)).toEqual([])
  })

  it('backs every fact with a secure source and keeps it to a tidbit', () => {
    expect(FEED_FACTS.length).toBeGreaterThanOrEqual(25)
    for (const item of FEED_FACTS) {
      expect(item.id).toMatch(/^fact-/)
      expect(item.sourceUrl).toMatch(/^https:\/\//)
      expect(item.evidence).toBeTruthy()
      expect(item.body!.length).toBeLessThanOrEqual(220)
    }
  })

  // The owner asked for activities with every source credited.
  it('credits every activity with secure sources and gives it something to do', () => {
    const activities = FEED_ITEMS.filter((item) => item.kind === 'activity')
    expect(activities.length).toBeGreaterThanOrEqual(6)
    for (const item of activities) {
      expect(item.id).toMatch(/^activity-/)
      expect(item.credits!.length).toBeGreaterThan(0)
      for (const credit of item.credits!) expect(credit.url).toMatch(/^https:\/\//)
      const task = item.activity!
      if (task.type === 'match') expect(task.pairs.length).toBeGreaterThanOrEqual(3)
      else expect(task.answers.length).toBeGreaterThan(0)
    }
  })

  // The owner narrowed the Feed to scientific topics, plus economics principles
  // with no recommendations (2026-11-29): no health guidance, self-help,
  // music, food, history, philosophy, or career topics.
  it('has only scientific topics, plus Economics', () => {
    expect(FEED_TOPICS.map((topic) => topic.label)).toEqual(['AI', 'Coding', 'Math', 'Science', 'Space', 'Economics', 'Planet'])
  })

  it.each(FEED_TOPICS.map(({ topic, label }) => [label, topic] as const))('%s has plenty, and not only long videos', (_label, topic) => {
    const items = FEED_ITEMS.filter((item) => item.topic === topic)
    expect(items.length).toBeGreaterThanOrEqual(8)
    expect(items.some((item) => item.kind === 'short')).toBe(true)
    expect(items.some((item) => item.kind === 'fact')).toBe(true)
  })

  it('still includes the channels the owner named', () => {
    const channels = FEED_VIDEOS.map((video) => video.channel)
    expect(channels).toContain('Veritasium')
    expect(channels).toContain('3Blue1Brown')
  })
})

describe('the ranking', () => {
  it('shows only the chosen topic', () => {
    const ranked = rankFeed(FEED_ITEMS, profile({ topic: 'space' }), context)
    expect(ranked.length).toBeGreaterThan(0)
    expect(ranked.every((item) => item.topic === 'space')).toBe(true)
  })

  it('shows every topic under For you', () => {
    const topics = new Set(rankFeed(FEED_ITEMS, profile(), context).map((item) => item.topic))
    expect(topics.size).toBe(FEED_TOPICS.length)
  })

  it('mixes videos, shorts, facts, and activities', () => {
    const ranked = rankFeed(FEED_ITEMS, profile(), context)
    expect(new Set(ranked.slice(0, 10).map((item) => item.kind)).size).toBeGreaterThanOrEqual(3)
    expect(ranked.slice(0, 48).some((item) => item.kind === 'activity')).toBe(true)
    for (let i = 2; i < 40; i++) {
      expect(new Set([ranked[i - 2].kind, ranked[i - 1].kind, ranked[i].kind]).size).toBeGreaterThan(1)
    }
  })

  it('never shows a removed item', () => {
    const hidden = FEED_ITEMS[0].id
    expect(positionOf(rankFeed(FEED_ITEMS, profile({ hidden: [hidden] }), context), hidden)).toBe(-1)
  })

  it('puts more from a liked channel ahead, and says why', () => {
    const library = [v('a', 'Plain'), v('b', 'Plain'), v('c', 'Loved'), v('liked', 'Loved')]
    const ranked = rankFeed(library, profile({ liked: ['liked'] }), context)
    expect(ranked[0].channel).toBe('Loved')
    expect(ranked[0].reason).toBe('Because you liked Loved')
  })

  it('learns which topics are liked, across channels', () => {
    const library = [v('m1', 'One', ['x'], 'math'), v('s1', 'Two', ['y'], 'space'), v('s2', 'Three', ['z'], 'space')]
    const ranked = rankFeed(library, profile({ liked: ['s1'] }), context)
    expect(positionOf(ranked, 's2')).toBeLessThan(positionOf(ranked, 'm1'))
  })

  it('pushes back channels and topics marked not for me', () => {
    const library = [v('x', 'Disliked', ['bad']), v('y', 'Disliked', ['bad']), v('z', 'Fine', ['good'])]
    expect(rankFeed(library, profile({ hidden: ['x'] }), context)[0].id).toBe('z')
  })

  it('connects items to the roadmap by whole words', () => {
    const library = [v('a', 'One', ['graph']), v('b', 'Two', ['recursion'])]
    const onRoadmap = rankFeed(library, profile(), {
      ...context,
      roadmapText: 'recursion basics',
      roadmapSteps: ['Recursion basics'],
    })
    expect(onRoadmap[0].id).toBe('b')
    // Regression (cold agent review): it showed the raw tag, "...: recursion".
    expect(onRoadmap[0].reason).toBe('Connected to “Recursion basics” on your roadmap')
    const fromGoal = rankFeed(library, profile(), { ...context, roadmapText: 'learn recursion' })
    expect(fromGoal[0].reason).toBe('Connected to your goal')
    const noMatch = rankFeed([v('a', 'One', ['graph'])], profile(), { ...context, roadmapText: 'a paragraph' })
    expect(noMatch[0].reason).not.toMatch(/roadmap/)
  })

  // Regression (cold user test, 2026-11-22): a "Binary search" step was shown
  // a video on binary numbers, and "Git: your work’s history" a music history one.
  it('doesn’t connect a word that means something else inside a phrase', () => {
    const connected = (tag: string, step: string) =>
      rankFeed([v('a', 'One', [tag])], profile(), {
        ...context,
        roadmapText: toFeedWords(step),
        roadmapSteps: [step],
      })[0].reason.includes('roadmap')
    expect(connected('binary', 'Binary search')).toBe(false)
    expect(connected('search', 'Trees and binary search trees')).toBe(false)
    expect(connected('learning', 'What machine learning is')).toBe(false)
    expect(connected('network', 'Neural networks')).toBe(false)
    expect(connected('networks', 'Deep networks')).toBe(false)
    expect(connected('history', 'Git: your work’s history')).toBe(false)
    // The word on its own, and the whole phrase, still connect.
    expect(connected('binary', 'Bits, bytes, and binary')).toBe(true)
    expect(connected('binary search', 'Binary search')).toBe(true)
    expect(connected('machine learning', 'What machine learning is')).toBe(true)
    expect(connected('neural network', 'Neural networks')).toBe(true)
    expect(connected('tree', 'Trees and binary search trees')).toBe(true)
  })

  it('moves watched videos to the back', () => {
    const library = [v('a', 'One'), v('b', 'Two'), v('c', 'Three')]
    const ranked = rankFeed(library, profile({ watched: ['a'] }), context)
    expect(ranked[ranked.length - 1].id).toBe('a')
  })

  it('doesn’t play the same channel twice in a row when it can help it', () => {
    const library = [v('a', 'Big'), v('b', 'Big'), v('c', 'Big'), v('d', 'Small'), v('e', 'Other')]
    const channels = rankFeed(library, profile({ liked: ['a'] }), context).map((video) => video.channel)
    expect(channels.slice(0, 5)).toEqual(['Big', expect.not.stringMatching('Big'), 'Big', expect.not.stringMatching('Big'), 'Big'])
  })

  it('keeps the same order all day, and refreshes the next day', () => {
    const today = rankFeed(FEED_ITEMS, profile(), context).map((video) => video.id)
    expect(rankFeed(FEED_ITEMS, profile(), context).map((video) => video.id)).toEqual(today)
    expect(rankFeed(FEED_ITEMS, profile(), { ...context, dayNumber: 101 }).map((video) => video.id)).not.toEqual(today)
  })
})

describe('adapting while scrolling', () => {
  const library = [v('now', 'Loved'), v('p', 'Plain'), v('q', 'Plain2'), v('r', 'Loved')]

  it('leaves what’s been seen alone, and moves liked channels up in what’s to come', () => {
    const before = rankFeed(library, profile({ watched: ['r'] }), { ...context, dayNumber: 3 })
    const start = [before.find((x) => x.id === 'now')!, ...before.filter((x) => x.id !== 'now')]
    const after = rerankAfter(library, start, 0, profile({ liked: ['now'] }), { ...context, dayNumber: 3 })
    expect(after[0].id).toBe('now')
    expect(after[1].id).not.toBe('r') // Same channel never follows itself...
    expect(positionOf(after, 'r')).toBe(2) // ...but it's next after one other.
  })

  it('drops a removed item so the next one slides into its place', () => {
    const start = rankFeed(library, profile(), context)
    const removed = start[1].id
    const after = rerankAfter(library, start, 1, profile({ hidden: [removed] }), context)
    expect(after.map((x) => x.id)).not.toContain(removed)
    expect(after).toHaveLength(3)
    expect(after[0].id).toBe(start[0].id)
  })
})

// The owner asked that the Feed suggest nothing about gambling or betting
// (2026-11-29), after a Two Cents video on prediction markets appeared.
describe('what the Feed suggests', () => {
  it('has nothing about gambling or betting', () => {
    // Not the word "bet" alone: "A Physics Professor Bet Me $10,000" is a physics video.
    const betting = /\b(gambl\w*|betting|casinos?|lotter(y|ies)|sportsbooks?|prediction markets?|polymarket|kalshi)\b/i
    const flagged = FEED_ITEMS.filter((item) => betting.test([item.title, item.body ?? '', ...item.tags].join(' ')))
    expect(flagged.map((item) => item.title)).toEqual([])
  })

  // Science only, plus economics principles (the owner, 2026-11-29).
  it('has no medical advice or politics', () => {
    const offTopic =
      /\b(medications?|medicines?|drugs?|diets?|dieting|vaccines?|therapy|brush(ing)? your teeth|elections?|president|senators?|democrats?|republicans?|liberals?|conservatives?|partisan)\b/i
    const flagged = FEED_ITEMS.filter((item) => offTopic.test([item.title, item.body ?? '', ...item.tags].join(' ')))
    expect(flagged.map((item) => item.title)).toEqual([])
  })

  it('explains economics without recommending what to do with money', () => {
    const advice = /\b(advice|should (i|you)|buy|sell|invest in|best (stocks?|funds?)|get rich|debt trap|scams?)\b/i
    const economics = FEED_ITEMS.filter((item) => item.topic === 'money')
    expect(economics.length).toBeGreaterThanOrEqual(8)
    expect(economics.filter((item) => advice.test([item.title, item.body ?? ''].join(' '))).map((i) => i.title)).toEqual([])
  })
})

// The owner asked that the Feed cover every domain (2026-11-29): each roadmap
// topic, in every subject, has at least one Feed item connected to it.
describe('the Feed covers every roadmap topic', () => {
  const topics = SUBJECTS.flatMap((subject) => subject.topics)
  it.each(topics.map((topic) => [topic.title, topic] as const))('%s', (_title, topic) => {
    const ranked = rankFeed(FEED_ITEMS, profile(), {
      ...context,
      roadmapText: toFeedWords(topic.title),
      roadmapSteps: [topic.title],
    })
    expect(ranked.filter((item) => item.reason.includes('on your roadmap')).length).toBeGreaterThan(0)
  })
})

// Regression (cold-user test, 2026-11-29): "…Tests.”." had a doubled full stop.
describe('the “Not for me” message', () => {
  it('ends the sentence once, whether or not the title has its own punctuation', () => {
    expect(removedNotice('AI Doesn’t Know Anything. It Just Passes Tests.')).toBe(
      'Removed “AI Doesn’t Know Anything. It Just Passes Tests.” You’ll see less like it.',
    )
    expect(removedNotice('How Computers Calculate')).toBe('Removed “How Computers Calculate”. You’ll see less like it.')
  })
})

describe('the saved profile', () => {
  const real = FEED_ITEMS[0].id

  it('survives saving, and drops anything it doesn’t recognize', () => {
    localStorage.setItem(
      'pathfinder-feed',
      JSON.stringify({ topic: 'astrology', liked: [real, real, 'fake'], hidden: 'oops', watched: null }),
    )
    expect(loadFeedProfile()).toEqual({ topic: FOR_YOU, liked: [real], hidden: [], watched: [] })
    saveFeedProfile({ topic: 'ai', liked: [], hidden: [], watched: [real] })
    expect(loadFeedProfile()).toEqual({ topic: 'ai', liked: [], hidden: [], watched: [real] })
  })

  it('keeps likes saved before the topic bar existed', () => {
    localStorage.setItem('pathfinder-feed', JSON.stringify({ domains: ['math'], liked: [real], hidden: [], watched: [] }))
    expect(loadFeedProfile()).toEqual({ topic: FOR_YOU, liked: [real], hidden: [], watched: [] })
  })
})
