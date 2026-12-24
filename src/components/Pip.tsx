import { starPath } from '../fun/art'
import './Pip.css'

export type PipMood = 'happy' | 'cheer' | 'focus'

// Wings, as short thick strokes from each shoulder: one waves when happy,
// both lift to cheer, and both come forward to hold a book while focusing.
const LEFT_WINGS: Record<PipMood, string> = {
  happy: 'M31 68q-9 8 -8 20',
  cheer: 'M31 62q-12 -6 -15 -20',
  focus: 'M32 76q4 12 14 14',
}

const RIGHT_WINGS: Record<PipMood, string> = {
  happy: 'M89 64q12 -4 16 -17',
  cheer: 'M89 62q12 -6 15 -20',
  focus: 'M88 76q-4 12 -14 14',
}

// Pip, the app's study buddy: a little navigator owl in a captain's hat, at
// home in the night sky of the Pole Star Dhruvast is named for. An original drawing; the hat's
// badge is the North Star.
function Pip({ mood = 'happy', size = 96 }: { mood?: PipMood; size?: number }) {
  const eyeHeight = mood === 'focus' ? 2.6 : 7.5
  return (
    <svg className={`pip pip-${mood}`} viewBox="0 0 120 120" width={size} height={size} aria-hidden="true">
      <ellipse className="pip-shadow" cx="60" cy="113" rx="22" ry="3.5" />
      <g className="pip-body-group">
        <ellipse className="pip-foot" cx="50" cy="104" rx="6" ry="3.5" />
        <ellipse className="pip-foot" cx="70" cy="104" rx="6" ry="3.5" />
        <path className="pip-ear" d="M33 46l-4 -16l14 10z" />
        <path className="pip-ear" d="M87 46l4 -16l-14 10z" />
        <ellipse className="pip-body" cx="60" cy="70" rx="32" ry="34" />
        <path className="pip-limb pip-arm-left" d={LEFT_WINGS[mood]} />
        <path className="pip-limb pip-arm-right" d={RIGHT_WINGS[mood]} />
        <ellipse className="pip-belly" cx="60" cy="84" rx="19" ry="18" />
        <path className="pip-feathers" d="M50 80l3 3l3 -3M64 80l3 3l3 -3M57 89l3 3l3 -3" />
        <circle className="pip-face" cx="47" cy="58" r="14" />
        <circle className="pip-face" cx="73" cy="58" r="14" />
        <g className="pip-eyes">
          <ellipse className="pip-eye" cx="47" cy="58" rx="7" ry={eyeHeight} />
          <ellipse className="pip-eye" cx="73" cy="58" rx="7" ry={eyeHeight} />
          {mood !== 'focus' && (
            <>
              <circle className="pip-glint" cx="49.5" cy="55.5" r="2.2" />
              <circle className="pip-glint" cx="75.5" cy="55.5" r="2.2" />
            </>
          )}
        </g>
        <ellipse className="pip-cheek" cx="36" cy="70" rx="3.5" ry="2.4" />
        <ellipse className="pip-cheek" cx="84" cy="70" rx="3.5" ry="2.4" />
        {mood === 'cheer' ? (
          <path className="pip-beak open" d="M55 64h10l-5 5zM56 71h8l-4 4z" />
        ) : (
          <path className="pip-beak" d="M55 64h10l-5 8z" />
        )}
        {/* The captain's hat, worn at a slight tilt. */}
        <g className="pip-hat" transform="rotate(-8 60 30)">
          <ellipse className="pip-hat-crown" cx="60" cy="28" rx="23" ry="9" />
          <rect className="pip-hat-band" x="39" y="28" width="42" height="8" rx="2" />
          <path className="pip-hat-visor" d="M37 36q23 10 46 0l-1 3q-22 9 -44 0z" />
          <path className="pip-hat-badge" d={starPath(60, 32, 4.5)} />
        </g>
        {mood === 'focus' && (
          <g>
            <path className="pip-book" d="M40 84l20 5l20 -5v17l-20 5l-20 -5z" />
            <path className="pip-book-spine" d="M60 89v17" />
          </g>
        )}
      </g>
    </svg>
  )
}

export default Pip
