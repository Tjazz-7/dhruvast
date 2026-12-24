import { useEffect, useRef, useState, type MouseEvent } from 'react'
import { Link } from 'react-router-dom'
import ConfirmButton from '../components/ConfirmButton'
import FeedActivity from '../components/FeedActivity'
import Pip from '../components/Pip'
import { popColorOf } from '../fun/art'
import { FEED_ITEMS } from '../feed/library'
import { EMPTY_PROFILE, currentFeedContext, loadFeedProfile, removedNotice, saveFeedProfile } from '../feed/profile'
import { FOR_YOU, rankFeed, rerankAfter, type FeedChoice, type FeedProfile, type RankedItem } from '../feed/rank'
import { FEED_TOPICS } from '../feed/videos'
import './FeedPage.css'

const withItem = <T,>(list: T[], item: T) => (list.includes(item) ? list : [...list, item])
const withoutItem = <T,>(list: T[], item: T) => list.filter((other) => other !== item)

const KIND_LABELS = { long: 'Video', short: 'Short', fact: 'Quick fact', activity: 'Activity' }
const BAR_SCROLL = 260
// Cards are added a batch at a time as the student scrolls, so opening the
// feed doesn't build every card in the library at once.
const BATCH_SIZE = 24

type Notice = { text: string; undo?: () => void }

export const NOTICE_MS = 4000
export const UNDO_NOTICE_MS = 8000

// A reels-style column of hand-picked videos, shorts, quick facts, and activities, with a
// bar of topics across the top, ordered by src/feed/rank.ts.
function FeedPage() {
  const [profile, setProfile] = useState(loadFeedProfile)
  const [context] = useState(currentFeedContext)
  const [order, setOrder] = useState(() => rankFeed(FEED_ITEMS, profile, context))
  const [playingId, setPlayingId] = useState<string | null>(null)
  const [notice, setNotice] = useState<Notice | null>(null)
  const [shownCount, setShownCount] = useState(BATCH_SIZE)
  const scrollerRef = useRef<HTMLDivElement>(null)

  useEffect(() => saveFeedProfile(profile), [profile])

  // A notice goes away on its own; one with Undo stays long enough to use it.
  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => setNotice(null), notice.undo ? UNDO_NOTICE_MS : NOTICE_MS)
    return () => clearTimeout(timer)
  }, [notice])

  const rebuild = (next: FeedProfile) => {
    setProfile(next)
    setOrder(rankFeed(FEED_ITEMS, next, context))
    setShownCount(BATCH_SIZE)
    setPlayingId(null)
    setNotice(null)
    scrollerRef.current?.scrollTo?.({ top: 0 })
  }

  // The item being acted on stays in place; only what comes after it changes.
  const adapt = (item: RankedItem, next: FeedProfile) => {
    setProfile(next)
    setOrder((current) => rerankAfter(FEED_ITEMS, current, current.findIndex((other) => other.id === item.id), next, context))
  }

  const toggleLike = (item: RankedItem) => {
    const liked = profile.liked.includes(item.id)
    adapt(item, { ...profile, liked: liked ? withoutItem(profile.liked, item.id) : [...profile.liked, item.id] })
    setNotice({ text: liked ? 'Like removed.' : 'Got it. More like this is coming up.' })
  }

  const hide = (item: RankedItem) => {
    const orderBefore = order
    const wasLiked = profile.liked.includes(item.id)
    if (playingId === item.id) setPlayingId(null)
    adapt(item, { ...profile, hidden: [...profile.hidden, item.id], liked: withoutItem(profile.liked, item.id) })
    setNotice({
      text: removedNotice(item.title),
      // Undoes only the removal, so anything watched since is kept.
      undo: () => {
        setProfile((current) => ({
          ...current,
          hidden: withoutItem(current.hidden, item.id),
          liked: wasLiked ? withItem(current.liked, item.id) : current.liked,
        }))
        setOrder(orderBefore)
        setNotice(null)
      },
    })
  }

  const play = (item: RankedItem) => {
    setPlayingId(item.id)
    setProfile((current) => ({ ...current, watched: withItem(current.watched, item.id) }))
  }

  return (
    <div className="feed">
      <header className="feed-header">
        <h1>Your feed</h1>
        <TopicBar selected={profile.topic} onSelect={(topic) => rebuild({ ...profile, topic })} />
      </header>

      <div ref={scrollerRef} className="feed-reels" tabIndex={0} aria-label="Feed">
        {order.slice(0, shownCount).map((item) => (
          <Reel
            key={item.id}
            item={item}
            liked={profile.liked.includes(item.id)}
            watched={profile.watched.includes(item.id)}
            playing={playingId === item.id}
            fromRoadmap={item.kind === 'activity' && (item.credits ?? []).some((c) => context.roadmapUrls.includes(c.url))}
            onDone={() => setProfile((current) => ({ ...current, watched: withItem(current.watched, item.id) }))}
            onPlay={() => play(item)}
            onStop={() => setPlayingId((current) => (current === item.id ? null : current))}
            onLike={() => toggleLike(item)}
            onHide={() => hide(item)}
          />
        ))}
        {shownCount < order.length ? (
          <LoadMore remaining={order.length - shownCount} onMore={() => setShownCount((count) => count + BATCH_SIZE)} />
        ) : (
          <FeedEnd onReset={() => rebuild({ ...EMPTY_PROFILE, topic: profile.topic })} />
        )}
      </div>

      {notice && (
        <p className="feed-notice" role="status">
          {notice.text}
          {notice.undo && (
            <button type="button" onClick={notice.undo}>
              Undo
            </button>
          )}
        </p>
      )}
    </div>
  )
}

function TopicBar({ selected, onSelect }: { selected: FeedChoice; onSelect: (topic: FeedChoice) => void }) {
  const barRef = useRef<HTMLDivElement>(null)
  const nudge = (left: number) => barRef.current?.scrollBy?.({ left, behavior: 'smooth' })

  // A saved topic far along the bar is scrolled into view when the page opens.
  useEffect(() => {
    barRef.current?.querySelector('[aria-pressed="true"]')?.scrollIntoView?.({ block: 'nearest', inline: 'center' })
  }, [])
  const choices: { topic: FeedChoice; label: string }[] = [{ topic: FOR_YOU, label: 'For you' }, ...FEED_TOPICS]

  return (
    <div className="feed-topic-row">
      <button type="button" className="feed-topic-arrow" aria-label="Scroll topics left" onClick={() => nudge(-BAR_SCROLL)}>
        ‹
      </button>
      <div ref={barRef} className="feed-topics" role="group" aria-label="Topics">
        {choices.map(({ topic, label }) => (
          <button
            key={topic}
            type="button"
            className={`pop-${popColorOf(topic)}`}
            aria-pressed={selected === topic}
            onClick={() => onSelect(topic)}
          >
            {label}
          </button>
        ))}
      </div>
      <button type="button" className="feed-topic-arrow" aria-label="Scroll topics right" onClick={() => nudge(BAR_SCROLL)}>
        ›
      </button>
    </div>
  )
}

function Reel({
  item,
  liked,
  watched,
  playing,
  fromRoadmap,
  onPlay,
  onStop,
  onLike,
  onHide,
  onDone,
}: {
  item: RankedItem
  liked: boolean
  watched: boolean
  playing: boolean
  // An activity drawn from a resource on the student's roadmap is marked, so
  // meeting it in both places reads as connected, not repeated.
  fromRoadmap: boolean
  onPlay: () => void
  onStop: () => void
  onLike: () => void
  onHide: () => void
  onDone: () => void
}) {
  const reelRef = useRef<HTMLElement>(null)

  // Scrolling away stops the video, so two never talk over each other.
  useEffect(() => {
    if (!playing || typeof IntersectionObserver === 'undefined' || !reelRef.current) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) onStop()
      },
      { threshold: 0.35 },
    )
    observer.observe(reelRef.current)
    return () => observer.disconnect()
  }, [playing, onStop])

  const goToNext = (event: MouseEvent<HTMLButtonElement>) =>
    event.currentTarget.closest('.reel')?.nextElementSibling?.scrollIntoView?.({ behavior: 'smooth' })

  const isFact = item.kind === 'fact'
  const isActivity = item.kind === 'activity'
  const isVideo = !isFact && !isActivity

  return (
    <article ref={reelRef} className={`reel pop-${popColorOf(item.channel)}`} aria-label={item.title}>
      <div className={`reel-card reel-card-${item.kind}`}>
        {isVideo && (
          <div className="reel-video">
            {playing ? (
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${item.id}?autoplay=1&rel=0`}
                title={item.title}
                allow="autoplay; encrypted-media; picture-in-picture"
                allowFullScreen
                referrerPolicy="strict-origin-when-cross-origin"
              />
            ) : (
              <button type="button" className="reel-play" aria-label={`Play ${item.title}`} onClick={onPlay}>
                <img src={`https://i.ytimg.com/vi/${item.id}/hqdefault.jpg`} alt="" loading="lazy" />
                <span className="reel-play-icon" aria-hidden="true" />
              </button>
            )}
          </div>
        )}

        <div className="reel-info">
          <p className="reel-why">
            <span className="reel-kind">{KIND_LABELS[item.kind]}</span> {item.reason}
            {fromRoadmap && <span className="reel-roadmap">From your roadmap</span>}
            {watched && isVideo && <span className="reel-watched">Watched</span>}
            {watched && isActivity && <span className="reel-watched">Done</span>}
          </p>
          <h2>{item.title}</h2>
          {isFact && (
            <>
              <p className="reel-fact-body">{item.body}</p>
              <a className="reel-source" href={item.sourceUrl} target="_blank" rel="noopener noreferrer">
                Source: {item.channel} ↗
              </a>
            </>
          )}
          {isActivity && (
            <>
              <p className="reel-fact-body">{item.body}</p>
              <FeedActivity id={item.id} activity={item.activity!} onDone={onDone} />
              <p className="reel-credits">
                {item.credits!.length > 1 ? 'Sources: ' : 'Source: '}
                {item.credits!.map((credit, i) => (
                  <span key={credit.url}>
                    {i > 0 && ' · '}
                    <a href={credit.url} target="_blank" rel="noopener noreferrer">
                      {credit.label} ↗
                    </a>
                  </span>
                ))}
              </p>
            </>
          )}
          {isVideo && <p className="feed-muted">{item.channel}</p>}
          {item.topic === 'money' && (
            // Economics explains how money systems work; it never recommends
            // what to do with money (the owner, 2026-11-29).
            <p className="reel-caution" role="note">
              Educational only, not financial advice.
            </p>
          )}
          <div className="reel-actions">
            <button type="button" className="reel-action" aria-pressed={liked} onClick={onLike}>
              <span aria-hidden="true">{liked ? '♥' : '♡'}</span> {liked ? 'Liked' : 'Like'}
            </button>
            <button type="button" className="reel-action" onClick={onHide}>
              Not for me
            </button>
            {isVideo && (
              <a
                className="reel-action"
                href={`https://www.youtube.com/watch?v=${item.id}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                Open on YouTube
              </a>
            )}
            <button type="button" className="reel-next" onClick={goToNext}>
              Next ↓
            </button>
          </div>
        </div>
      </div>
    </article>
  )
}

// Adds the next batch on its own when scrolled near, with a button as well for
// keyboards and browsers without scroll detection.
function LoadMore({ remaining, onMore }: { remaining: number; onMore: () => void }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined' || !ref.current) return
    const observer = new IntersectionObserver(([entry]) => entry.isIntersecting && onMore(), { rootMargin: '600px' })
    observer.observe(ref.current)
    return () => observer.disconnect()
  }, [onMore])
  return (
    <div ref={ref} className="feed-more">
      <button type="button" className="feed-more-button" onClick={onMore}>
        Show more ({remaining} left)
      </button>
    </div>
  )
}

// The feed ends on purpose: this is a study app, so it points back to studying.
function FeedEnd({ onReset }: { onReset: () => void }) {
  return (
    <section className="reel" aria-label="End of your feed">
      <div className="reel-card feed-end">
        <Pip mood="cheer" size={92} />
        <h2>That’s everything for now</h2>
        <p className="feed-muted">Curious about something you saw? Your next step is waiting.</p>
        <Link to="/" className="feed-primary">
          Back to studying
        </Link>
        <ConfirmButton
          className="feed-reset"
          message="Forget your likes, removed items, and watch history?"
          confirmLabel="Start fresh"
          onConfirm={onReset}
        >
          Reset what the feed has learned
        </ConfirmButton>
      </div>
    </section>
  )
}

export default FeedPage
