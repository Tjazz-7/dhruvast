// @vitest-environment jsdom
// The owner asked for a reels-style section tailored to the student, with a top bar
// of topics a college student would care about, and a mix of long videos,
// shorts, and quick facts instead of long videos alone.
import { act, fireEvent, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { FEED_ITEMS } from '../feed/library'
import { loadFeedProfile, saveFeedProfile } from '../feed/profile'
import type { FeedChoice } from '../feed/rank'
import { planRoadmap } from '../library/planner'
import { saveRoadmap } from '../roadmap/model'
import { UNDO_NOTICE_MS } from '../pages/FeedPage'
import { loadSessions } from '../study/sessions'
import { renderApp } from './renderApp'

const startWith = (topic: FeedChoice) => saveFeedProfile({ topic, liked: [], hidden: [], watched: [] })

const reels = () => Array.from(document.querySelectorAll<HTMLElement>('article.reel'))
const itemOf = (reel: HTMLElement) => FEED_ITEMS.find((item) => item.title === reel.getAttribute('aria-label'))!
const reelsOfKind = (kind: string) => reels().filter((reel) => itemOf(reel).kind === kind)
const topicBar = () => within(screen.getByRole('group', { name: 'Topics' }))
const showAll = async (user: ReturnType<typeof userEvent.setup>) => {
  while (screen.queryByRole('button', { name: /^Show more/ })) {
    await user.click(screen.getByRole('button', { name: /^Show more/ }))
  }
}

describe('the Feed tab', () => {
  it('stands out in the sidebar and opens the feed', async () => {
    const user = userEvent.setup()
    renderApp('/')
    const tab = within(screen.getByRole('navigation', { name: 'Main' })).getByRole('link', { name: 'Feed' })
    expect(tab.className).toMatch(/sidebar-link-special/)
    expect(within(screen.getByRole('navigation', { name: 'Main' })).getByRole('link', { name: 'Goals' }).className).not.toMatch(/special/)
    await user.click(tab)
    expect(screen.getByRole('heading', { level: 1, name: 'Your feed' })).toBeTruthy()
  })
})

// Economics explains how money systems work and never recommends anything,
// and every Economics card says so (the owner, 2026-11-29).
describe('the Economics topic', () => {
  it('labels every card as educational, not financial advice, and only those cards', async () => {
    startWith('money')
    const user = userEvent.setup()
    renderApp('/feed')
    expect(reels().length).toBeGreaterThan(0)
    for (const reel of reels()) {
      expect(within(reel).getByRole('note').textContent).toBe('Educational only, not financial advice.')
    }
    await user.click(topicBar().getByRole('button', { name: 'Science' }))
    expect(reels().every((reel) => within(reel).queryByRole('note') === null)).toBe(true)
  })
})

describe('the topic bar', () => {
  it('opens straight on For you, with no setup', () => {
    renderApp('/feed')
    expect(topicBar().getByRole('button', { name: 'For you', pressed: true })).toBeTruthy()
    expect(new Set(reels().map((reel) => itemOf(reel).topic)).size).toBeGreaterThan(5)
  })

  it('narrows the feed to one topic, and back again', async () => {
    startWith('math')
    const user = userEvent.setup()
    renderApp('/feed')
    await user.click(topicBar().getByRole('button', { name: 'Space' }))
    expect(topicBar().getByRole('button', { name: 'Space', pressed: true })).toBeTruthy()
    expect(topicBar().getByRole('button', { name: 'Math', pressed: false })).toBeTruthy()
    expect(reels().length).toBeGreaterThan(0)
    expect(reels().every((reel) => itemOf(reel).topic === 'space')).toBe(true)
  })

  it('remembers the topic after reopening the app', async () => {
    startWith('math')
    const user = userEvent.setup()
    const first = renderApp('/feed')
    await user.click(topicBar().getByRole('button', { name: 'Planet' }))
    first.unmount()
    renderApp('/feed')
    expect(topicBar().getByRole('button', { name: 'Planet', pressed: true })).toBeTruthy()
  })

  // Regression (found by a cold agent review): a saved topic near the end of
  // the bar opened scrolled out of sight.
  it('shows the saved topic when the page opens', () => {
    startWith('climate')
    const scrollIntoView = vi.fn()
    Element.prototype.scrollIntoView = scrollIntoView
    renderApp('/feed')
    expect(scrollIntoView.mock.contexts).toContain(topicBar().getByRole('button', { name: 'Planet' }))
  })

  it('stops the video playing when the topic changes', async () => {
    startWith('math')
    const user = userEvent.setup()
    renderApp('/feed')
    await user.click(within(reelsOfKind('long')[0]).getByRole('button', { name: /^Play/ }))
    expect(document.querySelector('iframe')).not.toBeNull()
    await user.click(topicBar().getByRole('button', { name: 'Space' }))
    expect(document.querySelector('iframe')).toBeNull()
  })
})

describe('quick facts', () => {
  it('reads in place and links to its source', () => {
    startWith('space')
    renderApp('/feed')
    const reel = reelsOfKind('fact')[0]
    const item = itemOf(reel)
    const card = within(reel)
    expect(card.getByText('Quick fact')).toBeTruthy()
    // Regression (found by a cold agent review): read aloud, the label and
    // the reason ran together as one word.
    expect(reel.querySelector('.reel-why')!.textContent).toMatch(/^Quick fact \S/)
    expect(card.getByText(item.body!)).toBeTruthy()
    const source = card.getByRole('link', { name: new RegExp(`^Source: ${item.channel}`) })
    expect(source.getAttribute('href')).toBe(item.sourceUrl)
    expect(source.getAttribute('rel')).toContain('noopener')
    expect(card.queryByRole('button', { name: /^Play/ })).toBeNull()
    expect(card.queryByRole('link', { name: 'Open on YouTube' })).toBeNull()
  })

  it('can be liked like anything else', async () => {
    startWith('space')
    const user = userEvent.setup()
    renderApp('/feed')
    const reel = reelsOfKind('fact')[0]
    await user.click(within(reel).getByRole('button', { name: 'Like' }))
    expect(loadFeedProfile().liked).toEqual([itemOf(reel).id])
  })
})

// The owner asked for activities in the feed: tap or type only, so they never
// fight the scrolling, credited unobtrusively, and marked when drawn from a
// resource on the roadmap.
describe('activities', () => {
  const activityReel = (title: string) => reels().find((reel) => reel.getAttribute('aria-label') === title)!

  it('matches pairs by tapping, says when a pick is wrong, and marks the card done', async () => {
    startWith('cs')
    const user = userEvent.setup()
    renderApp('/feed')
    await showAll(user)
    const card = within(activityReel('Which protocol does which job?'))
    expect(card.getByText('Activity')).toBeTruthy()

    await user.click(card.getByRole('button', { name: 'DNS' }))
    await user.click(card.getByRole('button', { name: 'Asks a server for a web page' }))
    expect(card.getByText('Not a pair — try another.')).toBeTruthy()

    const pairs: [string, string][] = [
      ['DNS', 'Turns a name like example.com into an address'],
      ['IP', 'Addresses packets and routes them between networks'],
      ['TCP', 'Delivers a reliable, in-order stream'],
      ['HTTP', 'Asks a server for a web page'],
    ]
    for (const [left, right] of pairs) {
      await user.click(card.getByRole('button', { name: left }))
      await user.click(card.getByRole('button', { name: right }))
    }
    expect(card.getByText('All matched!')).toBeTruthy()
    expect(card.getByText('Done')).toBeTruthy()
    expect(loadFeedProfile().watched).toContain('activity-protocols')
  })

  it('checks a typed answer loosely, and offers the answer after two misses', async () => {
    startWith('money')
    const user = userEvent.setup()
    renderApp('/feed')
    const card = within(activityReel('How much of your bank balance is insured?'))
    const box = card.getByLabelText('Your answer')
    await user.type(box, '100')
    await user.click(card.getByRole('button', { name: 'Check' }))
    expect(card.getByText('Not quite — try again.')).toBeTruthy()
    expect(card.queryByRole('button', { name: 'Show the answer' })).toBeNull()
    await user.clear(box)
    await user.type(box, '50')
    await user.click(card.getByRole('button', { name: 'Check' }))
    expect(card.getByRole('button', { name: 'Show the answer' })).toBeTruthy()
    await user.clear(box)
    await user.type(box, '$250,000')
    await user.click(card.getByRole('button', { name: 'Check' }))
    expect(card.getByText(/^Correct!/)).toBeTruthy()
    expect(loadFeedProfile().watched).toContain('activity-fdic')
  })

  it('credits every source, linking out safely', () => {
    startWith('ai')
    renderApp('/feed')
    const card = within(activityReel('Put a year on each AI milestone'))
    expect(card.getByText(/^Sources:/)).toBeTruthy()
    for (const name of [/^Dartmouth College/, /^arXiv/, /^The Nobel Prize/]) {
      expect(card.getByRole('link', { name }).getAttribute('rel')).toContain('noopener')
    }
  })

  it('marks an activity drawn from a resource on the roadmap', async () => {
    startWith('cs')
    saveRoadmap(planRoadmap({ statement: 'arrays and linked lists', subjectId: 'dsa', startLevel: 1, targetLevel: 1 }))
    const user = userEvent.setup()
    renderApp('/feed')
    await showAll(user)
    expect(within(activityReel('What is each one best at?')).getByText('From your roadmap')).toBeTruthy()
    expect(within(activityReel('Which protocol does which job?')).queryByText('From your roadmap')).toBeNull()
  })
})

describe('watching', () => {
  it('loads a video only when asked, using the privacy-friendly player', async () => {
    startWith('math')
    const user = userEvent.setup()
    renderApp('/feed')
    expect(document.querySelector('iframe')).toBeNull()

    const first = within(reelsOfKind('long')[0])
    await user.click(first.getByRole('button', { name: /^Play/ }))
    const player = document.querySelector('iframe')!
    expect(player.src).toMatch(/^https:\/\/www\.youtube-nocookie\.com\/embed\/[\w-]{11}\?/)
    expect(first.getByText('Watched')).toBeTruthy()
    expect(loadFeedProfile().watched).toHaveLength(1)
  })

  it('plays shorts in their own tall layout', async () => {
    startWith('math')
    const user = userEvent.setup()
    renderApp('/feed')
    const reel = reelsOfKind('short')[0]
    expect(reel.querySelector('.reel-card-short')).not.toBeNull()
    expect(within(reel).getByText('Short')).toBeTruthy()
    await user.click(within(reel).getByRole('button', { name: /^Play/ }))
    expect(reel.querySelector('iframe')).not.toBeNull()
  })

  it('plays one video at a time', async () => {
    startWith('math')
    const user = userEvent.setup()
    renderApp('/feed')
    await user.click(within(reelsOfKind('long')[0]).getByRole('button', { name: /^Play/ }))
    await user.click(within(reelsOfKind('short')[0]).getByRole('button', { name: /^Play/ }))
    expect(document.querySelectorAll('iframe')).toHaveLength(1)
  })

  it('links out safely', () => {
    startWith('math')
    renderApp('/feed')
    const link = within(reelsOfKind('long')[0]).getByRole('link', { name: 'Open on YouTube' })
    expect(link.getAttribute('href')).toMatch(/^https:\/\/www\.youtube\.com\/watch\?v=/)
    expect(link.getAttribute('rel')).toContain('noopener')
  })

  it('doesn’t count watching as study time', async () => {
    startWith('math')
    const user = userEvent.setup()
    renderApp('/feed')
    await user.click(within(reelsOfKind('long')[0]).getByRole('button', { name: /^Play/ }))
    expect(loadSessions()).toEqual([])
  })
})

describe('tailoring', () => {
  it('moves the liked channel up what’s to come, and keeps the current item in place', async () => {
    startWith('math')
    const user = userEvent.setup()
    renderApp('/feed')
    const channelOf = (reel: HTMLElement) => itemOf(reel).channel
    // A channel with other videos in the feed, so there's something to move up.
    const index = reels().findIndex((reel) => channelOf(reel) === '3Blue1Brown')
    const target = reels()[index]
    const title = target.getAttribute('aria-label')
    const channel = channelOf(target)
    const nextFromChannel = () => reels().findIndex((reel, i) => i > index && channelOf(reel) === channel)
    const before = nextFromChannel()

    await user.click(within(target).getByRole('button', { name: 'Like' }))
    expect(reels()[index].getAttribute('aria-label')).toBe(title)
    expect(within(reels()[index]).getByRole('button', { name: 'Liked', pressed: true })).toBeTruthy()
    expect(screen.getByRole('status').textContent).toMatch(/More like this/)
    expect(nextFromChannel()).toBeLessThanOrEqual(before)
    expect(within(reels()[nextFromChannel()]).getByText(`Because you liked ${channel}`)).toBeTruthy()
  })

  it('removes an item with Not for me, and can undo it', async () => {
    startWith('math')
    const user = userEvent.setup()
    renderApp('/feed')
    await showAll(user)
    const firstTitle = reels()[0].getAttribute('aria-label')!
    const count = reels().length

    await user.click(within(reels()[0]).getByRole('button', { name: 'Not for me' }))
    expect(reels()).toHaveLength(count - 1)
    expect(reels().some((reel) => reel.getAttribute('aria-label') === firstTitle)).toBe(false)
    expect(loadFeedProfile().hidden).toHaveLength(1)

    await user.click(within(screen.getByRole('status')).getByRole('button', { name: 'Undo' }))
    expect(reels()[0].getAttribute('aria-label')).toBe(firstTitle)
    expect(loadFeedProfile().hidden).toEqual([])
  })

  // A cold-user test found the removal notice stayed on screen for good,
  // covering the bottom of the Feed (2026-11-30).
  it('takes the removal notice away on its own, after time to undo', () => {
    startWith('math')
    vi.useFakeTimers()
    try {
      renderApp('/feed')
      fireEvent.click(within(reels()[0]).getByRole('button', { name: 'Not for me' }))
      expect(screen.getByRole('status').textContent).toMatch(/Undo/)
      act(() => vi.advanceTimersByTime(UNDO_NOTICE_MS - 1000))
      expect(screen.queryByRole('status')).toBeTruthy()
      act(() => vi.advanceTimersByTime(1000))
      expect(screen.queryByRole('status')).toBeNull()
      expect(loadFeedProfile().hidden).toHaveLength(1)
    } finally {
      vi.useRealTimers()
    }
  })

  // Regression (found by a cold agent review): Undo restored the whole profile
  // from before the removal, erasing a video watched in between.
  it('undoing a removal keeps what was watched since', async () => {
    startWith('math')
    const user = userEvent.setup()
    renderApp('/feed')
    const removed = itemOf(reels()[0]).id
    await user.click(within(reels()[0]).getByRole('button', { name: 'Not for me' }))
    const watched = itemOf(reelsOfKind('long')[0]).id
    await user.click(within(reelsOfKind('long')[0]).getByRole('button', { name: /^Play/ }))
    await user.click(within(screen.getByRole('status')).getByRole('button', { name: 'Undo' }))
    expect(loadFeedProfile().watched).toEqual([watched])
    expect(loadFeedProfile().hidden).toEqual([])
    expect(reels()[0].getAttribute('aria-label')).toBe(FEED_ITEMS.find((item) => item.id === removed)!.title)
  })

  it('remembers likes after reopening the app', async () => {
    startWith('math')
    const user = userEvent.setup()
    const first = renderApp('/feed')
    await user.click(within(reels()[0]).getByRole('button', { name: 'Like' }))
    first.unmount()
    renderApp('/feed')
    expect(screen.getAllByRole('button', { name: 'Liked', pressed: true })).toHaveLength(1)
  })
})

// Regression (cold agent review): For you built all 204 cards at once.
describe('loading in batches', () => {
  it('shows the first batch, then more when asked, and the end only at the end', async () => {
    renderApp('/feed')
    expect(reels()).toHaveLength(24)
    expect(screen.queryByRole('region', { name: 'End of your feed' })).toBeNull()
    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: /^Show more \(\d+ left\)/ }))
    expect(reels()).toHaveLength(48)
    while (screen.queryByRole('button', { name: /^Show more/ })) {
      await user.click(screen.getByRole('button', { name: /^Show more/ }))
    }
    expect(reels()).toHaveLength(FEED_ITEMS.length)
    expect(screen.getByRole('region', { name: 'End of your feed' })).toBeTruthy()
  })

  it('starts from the first batch again when the topic changes', async () => {
    const user = userEvent.setup()
    renderApp('/feed')
    await user.click(screen.getByRole('button', { name: /^Show more/ }))
    await user.click(topicBar().getByRole('button', { name: 'Math' }))
    await user.click(topicBar().getByRole('button', { name: 'For you' }))
    expect(reels()).toHaveLength(24)
  })
})

describe('the end of the feed', () => {
  it('sends the student back to studying', async () => {
    startWith('math')
    renderApp('/feed')
    await showAll(userEvent.setup())
    const end = within(screen.getByRole('region', { name: 'End of your feed' }))
    expect(end.getByRole('link', { name: 'Back to studying' }).getAttribute('href')).toBe('/')
  })

  it('can forget what it learned, after asking, and keeps the topic', async () => {
    startWith('math')
    const user = userEvent.setup()
    renderApp('/feed')
    await user.click(within(reels()[0]).getByRole('button', { name: 'Like' }))
    await showAll(user)
    await user.click(screen.getByRole('button', { name: 'Reset what the feed has learned' }))
    await user.click(screen.getByRole('button', { name: 'Start fresh' }))
    expect(loadFeedProfile()).toEqual({ topic: 'math', liked: [], hidden: [], watched: [] })
  })
})
