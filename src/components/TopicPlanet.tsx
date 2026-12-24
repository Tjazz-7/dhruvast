import { hashText, popColorOf, starPath } from '../fun/art'
import './TopicPlanet.css'

// A little planet drawn for one topic. Its look comes from the step's id, so
// every topic has its own world and keeps it, even if the step is renamed.
function TopicPlanet({ seed, size = 96 }: { seed: string; size?: number }) {
  const hash = hashText(seed)
  const hasRing = hash % 2 === 0
  const bands = 2 + ((hash >>> 3) % 3)
  const tilt = ((hash >>> 6) % 50) - 25
  const moonStart = (hash >>> 12) % 360
  const hasCraters = (hash >>> 18) % 2 === 0

  return (
    <svg className={`topic-planet pop-${popColorOf(seed)}`} viewBox="0 0 120 120" width={size} height={size} aria-hidden="true">
      <path className="topic-planet-spark" d={starPath(17, 24, 6)} />
      <path className="topic-planet-spark" d={starPath(104, 98, 4)} />
      <g transform={`rotate(${moonStart} 60 60)`}>
        <g className="topic-planet-orbit">
          <circle className="topic-planet-moon" cx="60" cy="7" r="5.5" />
        </g>
      </g>
      <g transform={`rotate(${tilt} 60 60)`}>
        <clipPath id={`planet-${hash}`}>
          <circle cx="60" cy="60" r="32" />
        </clipPath>
        <circle className="topic-planet-body" cx="60" cy="60" r="32" />
        <g clipPath={`url(#planet-${hash})`}>
          {Array.from({ length: bands }, (_, i) => (
            <rect key={i} className="topic-planet-band" x="20" y={36 + i * (52 / bands)} width="80" height={9 - i} rx="4" />
          ))}
          {hasCraters && (
            <>
              <circle className="topic-planet-crater" cx="47" cy="48" r="6" />
              <circle className="topic-planet-crater" cx="74" cy="71" r="4" />
            </>
          )}
          <path className="topic-planet-shade" d="M92 56a32 32 0 0 1-60 22a36 36 0 0 0 60-22z" />
          <ellipse className="topic-planet-shine" cx="48" cy="42" rx="11" ry="6" transform="rotate(-25 48 42)" />
        </g>
        {hasRing && <ellipse className="topic-planet-ring" cx="60" cy="60" rx="49" ry="10" />}
      </g>
    </svg>
  )
}

export default TopicPlanet
