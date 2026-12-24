import { starPath } from '../fun/art'
import { SKY_HEIGHT, SKY_WIDTH, describeSession, skyStars } from '../fun/sky'
import type { StudySession } from '../study/sessions'
import './StudySky.css'

// A picture of the student's study so far: one star per session, joined in the
// order they happened. The words above it say what it is, so a sky with one
// small star doesn't look like an empty box.
function StudySky({ sessions }: { sessions: StudySession[] }) {
  const stars = skyStars(sessions)
  const count = sessions.length
  return (
    <figure className="study-sky">
      <figcaption className="study-sky-title">
        <strong>Study sky</strong>
        <span>
          {count === 0
            ? 'No stars yet. Finish a session to light your first one.'
            : `${count} ${count === 1 ? 'star' : 'stars'} so far. Every session adds one, and longer sessions shine bigger.`}
        </span>
      </figcaption>
      <svg
        viewBox={`0 0 ${SKY_WIDTH} ${SKY_HEIGHT}`}
        role="img"
        aria-label={`Study sky: ${count} ${count === 1 ? 'star' : 'stars'}, one for each study session`}
      >
        <path className="study-sky-streak" d="M0 0l60 18" />
        {stars.length > 1 && (
          <polyline className="study-sky-line" points={stars.map((star) => `${star.x},${star.y}`).join(' ')} />
        )}
        {stars.map((star) => (
          <path
            key={star.id}
            className={`study-sky-star ${star.source}`}
            d={starPath(star.x, star.y, star.radius)}
            style={{ animationDelay: `${star.delay}s` }}
          >
            <title>{star.label}</title>
          </path>
        ))}
      </svg>
      <div className="study-sky-legend">
        <span className="study-sky-key roadmap">Roadmap</span>
        <span className="study-sky-key own">Off the Map</span>
        {count > 0 && <span className="study-sky-latest">Latest: {describeSession(sessions[0])}</span>}
      </div>
    </figure>
  )
}

export default StudySky
