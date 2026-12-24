// @vitest-environment jsdom
// The owner asked for a page of notices for the libraries the app uses, and for
// everything else that needs one (2026-12-03): the MIT license, among others,
// asks that a library's notice travel with the code.
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import dhruvastLicense from '../../LICENSE?raw'
import lock from '../../package-lock.json'
import packageInfo from '../../package.json'
import { FEED_VIDEOS } from '../feed/videos'
import { feedSources, resourceSites, videoChannels } from '../notices/credits'
import notices from '../notices/libraries.json'
import orbitronLicense from '../notices/orbitron-OFL.txt?raw'
import { reflow } from '../notices/reflow'
import { PURPOSES } from '../library/purposes'
import { createExampleRoadmap } from '../roadmap/model'
import { renderApp } from './renderApp'

describe('Library notices', () => {
  // A new or updated library without its notice should fail here, not ship.
  it('has a notice for every library the app ships, at the installed version', () => {
    const listed = new Map(notices.libraries.map((library) => [library.name, library.version]))
    for (const [path, info] of Object.entries(lock.packages as Record<string, { version?: string; dev?: boolean }>)) {
      const name = path.replace(/^.*node_modules\//, '')
      if (!path || info.dev || notices.typesOnly.includes(name)) continue
      expect(listed.get(name), `${name} needs a notice: run npm run notices`).toBe(info.version)
    }
  })

  it('carries each library’s own copyright line and license', () => {
    for (const library of notices.libraries) {
      expect(library.text, library.name).toMatch(/copyright/i)
      expect(library.license, library.name).toBeTruthy()
    }
    const react = notices.libraries.find((library) => library.name === 'react')!
    expect(react.text).toMatch(/Meta Platforms, Inc\. and affiliates/)
    expect(react.text).toMatch(/Permission is hereby granted/)
  })
})

// License text joined into paragraphs so it fits a phone (2026-12-03). Not a
// word of any notice may change.
describe('reflow', () => {
  const words = (text: string) => text.split(/\s+/).join(' ')
  const textOf = (name: string) => notices.libraries.find((library) => library.name === name)!.text

  it('keeps every word of every notice, in order', () => {
    for (const library of notices.libraries) expect(words(reflow(library.text)), library.name).toBe(words(library.text))
    expect(words(reflow(orbitronLicense))).toBe(words(orbitronLicense))
  })

  it('joins a paragraph’s lines but keeps copyright lines, lists, and headings apart', () => {
    expect(reflow(textOf('react'))).toMatch(/OTHER DEALINGS IN THE SOFTWARE\.$/)
    expect(reflow(textOf('react'))).toMatch(/obtaining a copy of this software/)
    expect(reflow(textOf('d3-ease'))).toMatch(/Mike Bostock\nCopyright 2001 Robert Penner/)
    expect(reflow(textOf('d3-ease'))).toMatch(/\n\n\* Redistributions in binary form/)
    expect(reflow(orbitronLicense)).toMatch(/\nPREAMBLE\nThe goals of the Open Font License/)
    expect(reflow(orbitronLicense)).toMatch(/\n2\) Original or Modified Versions/)
  })
})

describe('Credits', () => {
  it('names every Feed video’s channel once', () => {
    const channels = videoChannels()
    expect(new Set(channels).size).toBe(channels.length)
    for (const video of FEED_VIDEOS) expect(channels).toContain(video.channel)
  })

  it('links every fact source and lists the resource sites by address', () => {
    expect(feedSources().every((source) => source.url.startsWith('https://'))).toBe(true)
    expect(feedSources().map((source) => source.label)).toContain('The Nobel Prize')
    expect(resourceSites()).toContain('ocw.mit.edu')
    expect(resourceSites().some((site) => site.startsWith('www.'))).toBe(false)
  })

  // Regression (2026-12-24): resources for a goal's purpose, like interviews or
  // contests, were left out, so sites such as NeetCode had no credit.
  it('lists the sites used for each purpose and in the example roadmap', () => {
    const urls = [
      ...PURPOSES.flatMap((purpose) => [
        ...Object.values(purpose.topicResources).flat(),
        ...Object.values(purpose.steps).flatMap((steps) =>
          [...(steps.before ?? []), ...(steps.after ?? [])].flatMap((step) => step.resources),
        ),
      ]),
      ...createExampleRoadmap().steps.flatMap((step) => step.resources),
    ].map((resource) => resource.url)
    const listed = new Set(resourceSites())
    const missing = urls.map((url) => new URL(url).hostname.replace(/^www\./, '')).filter((site) => !listed.has(site))
    expect([...new Set(missing)]).toEqual([])
  })
})

describe('Notices page', () => {
  it('says the app was built with Claude Code', async () => {
    renderApp('/notices')
    const section = within(await screen.findByRole('region', { name: 'Dhruvast' }))
    expect(section.getByText(/Designed and directed by Dhruvast’s owner/)).toBeTruthy()
    const link = section.getByRole('link', { name: 'Claude Code' })
    expect(link.getAttribute('href')).toBe('https://claude.com/claude-code')
  })

  // The owner chose the AGPL plus paid commercial licenses (2026-12-24). The
  // app, package.json, and LICENSE file must all name the same license.
  it('says what license Dhruvast’s own code is under, matching the LICENSE file', async () => {
    renderApp('/notices')
    const section = within(await screen.findByRole('region', { name: 'Dhruvast' }))
    const link = section.getByRole('link', { name: 'GNU Affero General Public License, version 3' })
    expect(link.getAttribute('href')).toBe('https://www.gnu.org/licenses/agpl-3.0.html')
    expect(section.getByText(/commercial license/)).toBeTruthy()
    const code = section.getByRole('link', { name: 'Dhruvast’s own code' })
    expect(code.getAttribute('href')).toBe('https://github.com/Tjazz-7/dhruvast')
    expect(packageInfo.license).toBe('AGPL-3.0-only')
    expect(dhruvastLicense).toMatch(/GNU AFFERO GENERAL PUBLIC LICENSE\s+Version 3, 19 November 2007/)
  })

  // The owner couldn't find the link at the foot of Home, so it's in the sidebar
  // too, on every page (2026-12-03).
  it('opens from the sidebar on any page and shows the libraries, the font, and the outside content', async () => {
    const user = userEvent.setup()
    sessionStorage.setItem('dhruvast-intro-seen', '1')
    renderApp('/log')
    const sidebar = within(screen.getByRole('complementary'))
    await user.click(sidebar.getByRole('link', { name: 'Credits & notices' }))

    expect(await screen.findByRole('heading', { level: 1, name: 'Built on others’ work' })).toBeTruthy()
    const libraries = within(screen.getByRole('region', { name: 'Open-source libraries' }))
    expect(libraries.getAllByRole('listitem')).toHaveLength(notices.libraries.length)
    await user.click(libraries.getByText('react', { selector: '.notices-name' }))
    expect(libraries.getAllByText(/Meta Platforms, Inc\. and affiliates/).length).toBeGreaterThan(0)

    expect(screen.getByText(/SIL OPEN FONT LICENSE Version 1\.1/)).toBeTruthy()
    const videos = within(screen.getByRole('region', { name: 'Feed videos' }))
    expect(videos.getByText('3Blue1Brown')).toBeTruthy()
    expect(videos.getByRole('link', { name: 'YouTube Terms of Service' }).getAttribute('href')).toMatch(/^https:/)
    expect(screen.getByRole('region', { name: 'No endorsement' })).toBeTruthy()
  })
})
