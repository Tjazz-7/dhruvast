// Visits every resource link over the internet, so it is kept out of the
// normal test run; use `npm run check-links`.
import { expect, it } from 'vitest'
import { createExampleRoadmap } from '../roadmap/model'
import { PURPOSES } from './purposes'
import { SUBJECTS } from './subjects'
import { UNIVERSITIES } from './universities'

const urls = [
  ...new Set([
    ...SUBJECTS.flatMap((subject) => subject.topics.flatMap((topic) => topic.resources.map((r) => r.url))),
    ...PURPOSES.flatMap((purpose) => [
      ...Object.values(purpose.topicResources).flat(),
      ...Object.values(purpose.steps).flatMap((s) => [...(s.before ?? []), ...(s.after ?? [])].flatMap((x) => x.resources)),
    ])
      .map((r) => r.url)
      // NeetCode only shows a problem once its page runs in a browser, where these were checked by title.
      .filter((url) => !url.startsWith('https://neetcode.io/problems/')),
    ...createExampleRoadmap().steps.flatMap((step) => step.resources.map((r) => r.url)),
    ...UNIVERSITIES.flatMap((u) => [u.catalogUrl, ...Object.values(u.courses).flatMap((c) => (c.website ? [c.website] : []))]),
  ]),
]

async function check(url: string): Promise<string | null> {
  try {
    const response = await fetch(url, {
      redirect: 'follow',
      signal: AbortSignal.timeout(25_000),
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Dhruvast link check' },
    })
    return response.ok ? null : `${response.status} ${url}`
  } catch (error) {
    return `unreachable (${(error as Error).name}) ${url}`
  }
}

it(`every one of the ${urls.length} resource links loads`, async () => {
  const problems: string[] = []
  // A few at a time, so no site sees a burst of requests.
  for (let i = 0; i < urls.length; i += 5) {
    const results = await Promise.all(urls.slice(i, i + 5).map(check))
    problems.push(...results.filter((r): r is string => r !== null))
  }
  expect(problems).toEqual([])
}, 300_000)

// Course Explorer answers even for a course that doesn't exist, so a loaded
// page isn't enough: each course's page has to list terms it was offered.
it('every university course is a real course with terms on record', async () => {
  const problems: string[] = []
  for (const university of UNIVERSITIES) {
    for (const code of Object.keys(university.courses)) {
      const [department, number] = code.split(' ')
      const url = `${university.scheduleUrl}/${department}/${number}`
      try {
        const page = await (await fetch(url, { signal: AbortSignal.timeout(25_000) })).text()
        if (!/(Fall|Spring) 20\d\d/.test(page)) problems.push(`no terms listed: ${url}`)
      } catch (error) {
        problems.push(`unreachable (${(error as Error).name}) ${url}`)
      }
    }
  }
  expect(problems).toEqual([])
}, 300_000)

// Catches a course UIUC renames or retires: each name above must match the
// official catalog's name for that course today.
it('every university course still has the name the catalog gives it', async () => {
  const problems: string[] = []
  for (const university of UNIVERSITIES) {
    const departments = [...new Set(Object.keys(university.courses).map((code) => code.split(' ')[0]))]
    const catalogNames = new Map<string, string>()
    // Regression (2026-11-29): the catalog answered automated requests with a
    // holding page (status 202), and every course was reported as retired.
    // A department whose page lists no courses is reported once, as unread.
    const unread = new Set<string>()
    for (const department of departments) {
      const url = university.departmentCatalogUrl(department)
      try {
        const response = await fetch(url, { signal: AbortSignal.timeout(25_000) })
        const page = await response.text()
        const before = catalogNames.size
        for (const [, code, name] of page.matchAll(/>([A-Z]+&#160;\d+)\s*&#8194;\s*([^<]+?)\s*&#8194;/g)) {
          catalogNames.set(decodeHtml(code), decodeHtml(name))
        }
        if (catalogNames.size === before) {
          unread.add(department)
          problems.push(`couldn't read the catalog (status ${response.status}, no courses listed) ${url}`)
        }
      } catch (error) {
        unread.add(department)
        problems.push(`unreachable (${(error as Error).name}) ${url}`)
      }
    }
    for (const course of Object.values(university.courses)) {
      if (unread.has(course.code.split(' ')[0])) continue
      const official = catalogNames.get(course.code)
      if (official === undefined) problems.push(`${course.code} is no longer in the catalog`)
      else if (official !== course.name) problems.push(`${course.code} is now called "${official}", not "${course.name}"`)
    }
  }
  expect(problems).toEqual([])
}, 300_000)

function decodeHtml(text: string): string {
  return text
    .replace(/&#160;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&#(\d+);/g, (_, n: string) => String.fromCharCode(Number(n)))
    .trim()
}
