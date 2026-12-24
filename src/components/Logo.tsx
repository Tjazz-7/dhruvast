import './Logo.css'

// Dhruvast's mark: the North Star, which sailors steered by before maps and
// satellites, inside a faint compass ring, because the app's job is helping a
// student find their way. Drawn in the app's gold accent color.
function Logo() {
  return (
    <svg className="logo" viewBox={LOGO_VIEWBOX} fill="none" aria-hidden="true">
      <LogoMark />
    </svg>
  )
}

// The shapes alone, so the opening scene can draw the same mark at any size.
export function LogoMark({ className = '' }: { className?: string }) {
  return (
    <g className={className}>
      <circle className="logo-ring" cx="24" cy="24" r="15.5" strokeWidth="1.4" />
      <path className="logo-minor" d={MINOR_STAR_PATH} transform="rotate(45 24 24)" />
      <path className="logo-star" d={STAR_PATH} />
    </g>
  )
}

// A four-pointed star with gently curved sides, and a smaller one turned 45°
// behind it, like the points of a compass rose.
export const STAR_PATH = 'M24 2 Q26.3 21.7 46 24 Q26.3 26.3 24 46 Q21.7 26.3 2 24 Q21.7 21.7 24 2 Z'
const MINOR_STAR_PATH = 'M24 12 Q25 23 36 24 Q25 25 24 36 Q23 25 12 24 Q23 23 24 12 Z'
export const LOGO_VIEWBOX = '0 0 48 48'

export default Logo
