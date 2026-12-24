import { useRef, useState, type CSSProperties } from 'react'
import { prefersReducedMotion } from '../intro'
import { LOGO_VIEWBOX, LogoMark, STAR_PATH } from './Logo'
import './IntroScreen.css'

const EXIT_MS = 800
const HORIZON = 300
// Near the middle, so a phone-shaped screen, which crops the sides, still shows it.
const NORTH_STAR = { x: 450, y: 84 }

// A fixed scattering of stars above the horizon, the same on every visit. A
// tiny seeded random number generator spreads them without hand-placing each.
const STARS = (() => {
  let seed = 7
  const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  return Array.from({ length: 90 }, () => ({
    x: next() * 800,
    y: next() * (HORIZON - 30),
    r: next() < 0.85 ? 0.9 : 1.6,
    delay: `${(next() * 4).toFixed(2)}s`,
  }))
})()

// A row of gentle waves twice the scene's width, so sliding it left by one
// period loops seamlessly.
function wavePath(y: number, amplitude: number, period: number): string {
  let d = `M -${period} ${y}`
  for (let x = -period; x < 1000; x += period) {
    d += ` q ${period / 4} ${-amplitude} ${period / 2} 0 t ${period / 2} 0`
  }
  return d
}

// Where the intro's logo has to move, and how much to shrink, to land exactly
// on the sidebar's logo. Null when there's no sidebar logo on screen to land on.
function flightTo(from: Element | null): CSSProperties | null {
  const target = document.querySelector('.sidebar-brand .logo')
  if (!from || !target) return null
  const a = from.getBoundingClientRect()
  const b = target.getBoundingClientRect()
  if (a.width === 0 || b.width === 0) return null
  return {
    '--fly-x': `${b.left + b.width / 2 - (a.left + a.width / 2)}px`,
    '--fly-y': `${b.top + b.height / 2 - (a.top + a.height / 2)}px`,
    '--fly-scale': b.width / a.width,
  } as CSSProperties
}

// The first thing a visitor sees: a sailboat at night finds its way by the
// North Star, the idea behind Dhruvast. The scene dims, the star becomes the
// logo, and Start flies it to its place in the sidebar as the app appears.
// About five seconds, skippable from the start, and a still picture for anyone
// whose system asks for less motion.
function IntroScreen({ onStart }: { onStart: () => void }) {
  const [still] = useState(prefersReducedMotion)
  const [flight, setFlight] = useState<CSSProperties | null>(null)
  const [leaving, setLeaving] = useState(false)
  const logoRef = useRef<SVGSVGElement>(null)

  const start = () => {
    if (leaving) return
    if (still) {
      onStart()
      return
    }
    setFlight(flightTo(logoRef.current))
    setLeaving(true)
    setTimeout(onStart, EXIT_MS)
  }

  const classes = ['intro', still && 'still', leaving && 'leaving', leaving && !flight && 'no-target']
  return (
    <div className={classes.filter(Boolean).join(' ')} role="dialog" aria-modal="true" aria-label="Welcome to Dhruvast">
      <svg className="intro-scene" viewBox="0 0 800 450" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <linearGradient id="intro-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#020617" />
            <stop offset="0.55" stopColor="#0b1a3d" />
            <stop offset="1" stopColor="#24386b" />
          </linearGradient>
          <linearGradient id="intro-sea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#0d1f45" />
            <stop offset="1" stopColor="#030a1a" />
          </linearGradient>
          <radialGradient id="intro-halo">
            <stop offset="0" stopColor="#ffe9a8" stopOpacity="0.85" />
            <stop offset="0.35" stopColor="#f4c75b" stopOpacity="0.25" />
            <stop offset="1" stopColor="#f4c75b" stopOpacity="0" />
          </radialGradient>
        </defs>

        <rect width="800" height={HORIZON} fill="url(#intro-sky)" />
        {STARS.map((star, i) => (
          <circle key={i} className="intro-star" cx={star.x} cy={star.y} r={star.r} style={{ animationDelay: star.delay }} />
        ))}

        <g className="intro-north-star" style={{ transformOrigin: `${NORTH_STAR.x}px ${NORTH_STAR.y}px` }}>
          <circle cx={NORTH_STAR.x} cy={NORTH_STAR.y} r="70" fill="url(#intro-halo)" />
          <path d={STAR_PATH} fill="#fff1c4" transform={`translate(${NORTH_STAR.x - 18} ${NORTH_STAR.y - 18}) scale(0.75)`} />
        </g>

        <rect y={HORIZON} width="800" height={450 - HORIZON} fill="url(#intro-sea)" />
        {/* The star's light broken up by the waves: short glints, fading with distance. */}
        <g className="intro-reflection" fill="#ffd978">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <ellipse key={i} cx={NORTH_STAR.x} cy={HORIZON + 8 + i * 20} rx={10 - i * 1.2} ry="1.6" opacity={1 - i * 0.15} />
          ))}
        </g>
        <g className="intro-waves">
          <path d={wavePath(HORIZON + 14, 3, 80)} />
          <path d={wavePath(HORIZON + 44, 4, 120)} />
          <path d={wavePath(HORIZON + 92, 6, 160)} />
        </g>

        <g className="intro-boat">
          <g className="intro-boat-bob">
            <path className="intro-sail" d="M -2 -64 L -2 -8 L 34 -8 Z" />
            <path className="intro-sail back" d="M -6 -56 L -6 -8 L -28 -8 Z" />
            <line x1="-4" y1="-70" x2="-4" y2="-4" stroke="#c9d3ea" strokeWidth="2" />
            <path d="M -36 -6 L 42 -6 L 30 8 L -26 8 Z" fill="#5b3a29" />
            <circle className="intro-lantern" cx="34" cy="-12" r="2.4" fill="#ffd978" />
          </g>
        </g>
      </svg>

      {!leaving && (
        <button type="button" className="intro-skip" onClick={onStart}>
          Skip intro
        </button>
      )}

      <div className="intro-card">
        <svg ref={logoRef} className="intro-logo" style={flight ?? undefined} viewBox={LOGO_VIEWBOX} fill="none" aria-hidden="true">
          <LogoMark />
        </svg>
        <h1 className="intro-title">Dhruvast</h1>
        <p className="intro-tagline">Sailors found their way by one star. Here’s yours.</p>
        <button type="button" className="intro-start" autoFocus onClick={start}>
          Start
        </button>
      </div>
    </div>
  )
}

export default IntroScreen
