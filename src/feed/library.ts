import { FEED_ACTIVITIES } from './activities'
import { FEED_FACTS } from './facts'
import { FEED_VIDEOS } from './videos'

// Everything the feed can show: full videos, shorts, quick facts, and activities.
export const FEED_ITEMS = [...FEED_VIDEOS, ...FEED_FACTS, ...FEED_ACTIVITIES]
