import { describe, expect, it } from 'vitest'
import { FEED_ACTIVITIES } from './activities'
import { FEED_FACTS } from './facts'
import { FEED_VIDEOS } from './videos'

// Needs the internet, so it only runs via `npm run check-links`.
describe('every feed video can be played in the app', () => {
  // YouTube's oEmbed page answers only for a video that exists and allows embedding.
  it.each(FEED_VIDEOS.map((video) => [video.title, video] as const))('%s', async (_title, video) => {
    const watchUrl = `https://www.youtube.com/watch?v=${video.id}`
    const response = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(watchUrl)}`)
    expect(response.status).toBe(200)
  }, 30_000)
})

// The page's readable text, so evidence can be a whole phrase even where the
// page wraps a word or a date in a link or a styled span.
const readableText = (html: string) =>
  html
    .replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;|&#160;/g, ' ')
    .replace(/&#0?39;|&rsquo;|&#8217;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')

describe('every activity’s credits still load', () => {
  const credits = [...new Set(FEED_ACTIVITIES.flatMap((item) => item.credits!.map((credit) => credit.url)))]
  it.each(credits)('%s', async (url) => {
    const response = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0) Chrome/130 Safari/537.36', 'Accept-Language': 'en-US' },
    })
    expect(response.status).toBe(200)
  }, 30_000)
})

describe('every quick fact still matches its source', () => {
  it('uses evidence specific enough to stand for the fact', () => {
    for (const fact of FEED_FACTS) expect(fact.evidence!.length, fact.id).toBeGreaterThanOrEqual(9)
  })

  it.each(FEED_FACTS.map((fact) => [fact.title, fact] as const))('%s', async (_title, fact) => {
    const response = await fetch(fact.sourceUrl!, {
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0) Chrome/130 Safari/537.36', 'Accept-Language': 'en-US' },
    })
    expect(response.status).toBe(200)
    expect(readableText(await response.text())).toContain(fact.evidence!.replace(/’/g, "'"))
  }, 30_000)
})

// The owner wants no copyright problems anywhere in the app (2026-11-29). Each
// fact and activity is written in Dhruvast's own words: none may share more
// than six words in a row with the page it credits. Six allows the phrases
// that can't be said another way, like "between 40°F and 140°F". The quoted
// `evidence` is never shown in the app, so it isn't counted.
const MAX_SHARED_WORDS = 6

const wordsOf = (text: string) =>
  readableText(text)
    .replace(/[’‘]/g, "'")
    .toLowerCase()
    .replace(/[^a-z0-9'%$]+/g, ' ')
    .trim()
    .split(' ')
    .filter(Boolean)

// The longest run of the item's words that appears, in order, on the page.
function longestSharedRun(ours: string[], page: string): string[] {
  let best: string[] = []
  for (let start = 0; start < ours.length; start++) {
    for (let end = start + best.length + 1; end <= ours.length; end++) {
      if (!page.includes(` ${ours.slice(start, end).join(' ')} `)) break
      best = ours.slice(start, end)
    }
  }
  return best
}

describe('every fact and activity is in Dhruvast’s own words', () => {
  const items = [...FEED_FACTS, ...FEED_ACTIVITIES]
  it.each(items.map((item) => [item.title, item] as const))('%s', async (_title, item) => {
    const urls = item.credits ? item.credits.map((credit) => credit.url) : [item.sourceUrl!]
    let page = ' '
    for (const url of urls) {
      const response = await fetch(url, {
        headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0) Chrome/130 Safari/537.36', 'Accept-Language': 'en-US' },
      })
      // A blocked page has none of the source's words, so it would always pass.
      expect(response.status, `couldn’t read ${url}, so its wording is unchecked`).toBe(200)
      page += `${wordsOf(await response.text()).join(' ')} `
    }
    const shown = [item.title, item.body ?? '']
    if (item.activity?.type === 'type') shown.push(item.activity.explanation)
    if (item.activity?.type === 'match') shown.push(...item.activity.pairs.map((pair) => pair.join(' ')))
    for (const text of shown) {
      const shared = longestSharedRun(wordsOf(text), page)
      expect(shared.length, `“${shared.join(' ')}” is copied from ${urls.join(', ')}`).toBeLessThanOrEqual(MAX_SHARED_WORDS)
    }
  }, 60_000)
})
