import { useState } from 'react'
import { POKES_TO_PLAY, POKE_LINES } from '../fun/pip'
import CometGame from './CometGame'
import Pip from './Pip'
import './Companion.css'

// Pip with a speech bubble. Poking Pip enough times opens the hidden minigame.
function Companion({ line, size = 84 }: { line: string; size?: number }) {
  const [pokes, setPokes] = useState(0)
  const [playing, setPlaying] = useState(false)

  const poke = () => {
    if (pokes + 1 < POKES_TO_PLAY) {
      setPokes(pokes + 1)
      return
    }
    setPokes(0)
    setPlaying(true)
  }

  return (
    <div className="companion">
      <button type="button" className="companion-pip" aria-label="Pip, your study buddy" onClick={poke}>
        <span key={pokes} className={pokes > 0 ? 'companion-hop' : undefined}>
          <Pip size={size} mood={pokes > 2 ? 'cheer' : 'happy'} />
        </span>
      </button>
      <p className="companion-speech">{pokes > 0 ? POKE_LINES[pokes - 1] : line}</p>
      {playing && <CometGame onClose={() => setPlaying(false)} />}
    </div>
  )
}

export default Companion
