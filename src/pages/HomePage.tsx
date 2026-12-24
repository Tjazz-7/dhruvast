import { useState } from 'react'
import { Link } from 'react-router-dom'
import { loadGoal } from '../library/planner'
import { loadRoadmap, nextUnstudiedStep, topicSteps, type RoadmapStep } from '../roadmap/model'
import { LEARNING_MODES, loadPreferredMode, modeOf, suggestedResource } from '../roadmap/modes'
import { useStudy } from '../study/context'
import { toDateKey } from '../study/dates'
import { formatMinutes, minutesByStep, sessionsInLastDays, studyStreak, totalMinutes } from '../study/progress'
import { SESSION_LENGTHS } from '../study/sessions'
import { roadmapSubject } from '../study/subjects'
import Companion from '../components/Companion'
import TopicPlanet from '../components/TopicPlanet'
import { popColorOf } from '../fun/art'
import { pipLine } from '../fun/pip'
import './HomePage.css'

const QUOTES = [
  {
    text: 'Mathematics, rightly viewed, possesses not only truth, but supreme beauty.',
    author: 'Bertrand Russell',
  },
  { text: 'The purpose of computing is insight, not numbers.', author: 'Richard Hamming' },
  { text: 'Simplicity is prerequisite for reliability.', author: 'Edsger W. Dijkstra' },
]

function quoteOfTheDay() {
  const dayNumber = Math.floor(Date.now() / 86_400_000)
  return QUOTES[dayNumber % QUOTES.length]
}

// The next topic, why it's worth learning, and one button that opens its
// suggested resource and starts the clock: the shortest way from opening the
// app to actually studying.
function TodaysStep({ step, position, total }: { step: RoadmapStep; position: number; total: number }) {
  const { active, start } = useStudy()
  const [error, setError] = useState('')
  const resource = suggestedResource(step.resources, loadPreferredMode())
  const stepLink = `/roadmap?step=${encodeURIComponent(step.id)}`

  const startStudying = () => {
    if (!resource) return
    window.open(resource.url, '_blank', 'noopener,noreferrer')
    if (active) return
    const subject = roadmapSubject() ?? 'My roadmap'
    setError(start({ subject, plannedMinutes: SESSION_LENGTHS[0], stepId: step.id, stepTitle: step.title }) ?? '')
  }

  return (
    <section className={`home-today pop-${popColorOf(step.id)}`} aria-labelledby="home-today-title">
      <span className="home-today-planet">
        <TopicPlanet seed={step.id} />
      </span>
      <p className="home-next-label">
        Today’s step · {position} of {total}
      </p>
      <h2 id="home-today-title">{step.title || 'Untitled step'}</h2>
      {step.description && <p className="home-today-why">{step.description}</p>}
      {resource ? (
        <p className="home-today-resource">
          Start with <strong>{resource.title}</strong>
          <span className={`home-today-mode mode-${modeOf(resource.kind)}`}>
            {LEARNING_MODES.find((m) => m.mode === modeOf(resource.kind))?.label}
          </span>
        </p>
      ) : (
        <p className="home-today-resource">This step has no resources yet. Open it to add one.</p>
      )}
      <div className="home-today-actions">
        {resource && (
          <button type="button" className="home-start-button" onClick={startStudying}>
            {active ? 'Open it' : 'Start studying'}
          </button>
        )}
        <Link to={stepLink} className={resource ? 'home-today-secondary' : 'home-start-button'}>
          {resource ? 'See the whole step' : 'Open this step'}
        </Link>
      </div>
      {resource && (
        <p className="home-today-hint">
          {active
            ? 'Your session in the sidebar keeps running.'
            : `Opens in a new tab and starts a ${SESSION_LENGTHS[0]}-minute session.`}
        </p>
      )}
      {error && (
        <p className="home-today-error" role="alert">
          {error}
        </p>
      )}
    </section>
  )
}

// Fills the Today's step spot when there's no next topic to offer.
function NoStepToday({ hasRoadmap }: { hasRoadmap: boolean }) {
  return (
    <section className="home-today" aria-labelledby="home-today-title">
      <p className="home-next-label">Today’s step</p>
      <h2 id="home-today-title">{hasRoadmap ? 'Every step studied' : 'Set a goal'}</h2>
      <p className="home-today-why">
        {hasRoadmap
          ? 'You’ve studied every topic on your roadmap. Try its checkpoints, or set a new goal.'
          : 'Tell Dhruvast what you want to learn, and your next topic will wait for you here.'}
      </p>
      <div className="home-today-actions">
        <Link to={hasRoadmap ? '/roadmap' : '/goals'} className="home-start-button">
          {hasRoadmap ? 'Open my roadmap' : 'Set a goal'}
        </Link>
      </div>
    </section>
  )
}

function HomePage() {
  const { sessions, active } = useStudy()
  const [now] = useState(() => new Date())
  const quote = quoteOfTheDay()
  const roadmap = loadRoadmap()
  const studied = minutesByStep(sessions)
  const nextStep = roadmap ? nextUnstudiedStep(roadmap, studied) : null
  const weekMinutes = totalMinutes(sessionsInLastDays(sessions, 7, now))
  const streak = studyStreak(sessions, now)
  const roadmapSteps = roadmap ? topicSteps(roadmap) : []
  const isFirstVisit = !roadmap && !loadGoal() && sessions.length === 0
  const today = toDateKey(now)
  const pipSays = pipLine({
    studying: active !== null,
    sessionCount: sessions.length,
    streak,
    studiedToday: sessions.some((s) => toDateKey(new Date(s.startedAt)) === today),
    dayNumber: Math.floor(now.getTime() / 86_400_000),
  })

  // Home only says what to do next; the sidebar already links to every page.
  return (
    <div className="home">
      <header className="home-header">
        <p className="home-eyebrow">Your study space</p>
        <h1>What do you want to understand next?</h1>
      </header>

      <figure className="home-quote">
        <blockquote>“{quote.text}”</blockquote>
        <figcaption>{quote.author}</figcaption>
      </figure>

      {isFirstVisit ? (
        <section className="home-start" aria-label="Get started">
          <Companion line={pipSays} />
          <h2>Start with a goal</h2>
          <p>
            Tell Dhruvast what you want to learn. You’ll get a roadmap of topics, each with free
            resources to read, watch, or try, and you can start a timed study session from any step.
          </p>
          <Link to="/goals" className="home-start-button">
            Set your first goal
          </Link>
        </section>
      ) : (
        <>
          {nextStep ? (
            <TodaysStep
              step={nextStep}
              position={roadmapSteps.findIndex((s) => s.id === nextStep.id) + 1}
              total={roadmapSteps.length}
            />
          ) : (
            <NoStepToday hasRoadmap={roadmap !== null} />
          )}
          <div className="home-bottom">
            <Companion line={pipSays} />
            <Link to="/log" className="home-week">
              <span className="home-next-label">Last 7 days</span>
              <strong>{formatMinutes(weekMinutes)} studied</strong>
              <span>{streak > 0 ? `${streak}-day streak` : 'Start a session to begin a streak'}</span>
            </Link>
          </div>
        </>
      )}

      <footer className="home-footer">
        <Link to="/notices">Credits &amp; notices</Link>
      </footer>
    </div>
  )
}

export default HomePage
