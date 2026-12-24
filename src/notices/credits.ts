import { FEED_ACTIVITIES } from '../feed/activities'
import { FEED_FACTS } from '../feed/facts'
import { FEED_VIDEOS, type FeedCredit } from '../feed/videos'
import { ENGINEERING_SUBJECTS } from '../library/engineeringSubjects'
import { PURPOSES } from '../library/purposes'
import { SUBJECTS } from '../library/subjects'
import { createExampleRoadmap } from '../roadmap/model'

// Who made the outside content Dhruvast shows, worked out from the content
// itself, so a new video, fact, or resource is credited without anyone
// remembering to add it here.

const byLabel = (a: string, b: string) => a.localeCompare(b, 'en', { sensitivity: 'base' })

// Every channel whose videos play in the Feed.
export function videoChannels(): string[] {
  return [...new Set(FEED_VIDEOS.map((video) => video.channel))].sort(byLabel)
}

export const videoCount = () => FEED_VIDEOS.length

// Every page a Feed fact or activity draws on, one link per source.
export function feedSources(): FeedCredit[] {
  const credits: FeedCredit[] = [
    ...FEED_FACTS.flatMap((fact) => (fact.sourceUrl ? [{ label: fact.channel, url: fact.sourceUrl }] : [])),
    ...FEED_ACTIVITIES.flatMap((activity) => activity.credits ?? []),
  ]
  const firstPerSource = new Map<string, FeedCredit>()
  for (const credit of credits) if (!firstPerSource.has(credit.label)) firstPerSource.set(credit.label, credit)
  return [...firstPerSource.values()].sort((a, b) => byLabel(a.label, b.label))
}

// The sites roadmap steps link to, by address, like "ocw.mit.edu": from each
// topic, from each purpose (like interviews), and from the example roadmap.
export function resourceSites(): string[] {
  const resources = [
    ...[...SUBJECTS, ...ENGINEERING_SUBJECTS].flatMap((subject) => subject.topics.flatMap((topic) => topic.resources)),
    ...PURPOSES.flatMap((purpose) => [
      ...Object.values(purpose.topicResources).flat(),
      ...Object.values(purpose.steps).flatMap((steps) =>
        [...(steps.before ?? []), ...(steps.after ?? [])].flatMap((step) => step.resources),
      ),
    ]),
    ...createExampleRoadmap().steps.flatMap((step) => step.resources),
  ]
  return [...new Set(resources.map(({ url }) => new URL(url).hostname.replace(/^www\./, '')))].sort(byLabel)
}
