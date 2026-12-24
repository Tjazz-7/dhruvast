// The rules of Comet Catch, with no drawing in them, so they can be tested
// without a screen. The game asks for the next state once per frame.

export const FIELD = { width: 400, height: 300 }
export const PLAYER_Y = 268
export const GAME_SECONDS = 30
export const STARTING_LIVES = 3

const PLAYER_HALF_WIDTH = 26
const PLAYER_SPEED = 340
const ITEM_RADIUS = 11
const LONGEST_FRAME = 0.05

export const POINTS = { star: 1, comet: 5 }

export type FallingKind = 'star' | 'comet' | 'rock'
export type FallingItem = { id: number; kind: FallingKind; x: number; y: number; speed: number }

export type GameState = {
  playerX: number
  items: FallingItem[]
  score: number
  lives: number
  elapsed: number
  spawnIn: number
  nextId: number
  over: boolean
}

// direction moves the ship with the keyboard; targetX steers it with a pointer.
export type GameInput = { direction: -1 | 0 | 1; targetX: number | null }

export function newGame(): GameState {
  return {
    playerX: FIELD.width / 2,
    items: [],
    score: 0,
    lives: STARTING_LIVES,
    elapsed: 0,
    spawnIn: 0.3,
    nextId: 1,
    over: false,
  }
}

export function secondsLeft(state: GameState): number {
  return Math.max(0, Math.ceil(GAME_SECONDS - state.elapsed))
}

function clampToField(x: number): number {
  return Math.min(FIELD.width - PLAYER_HALF_WIDTH, Math.max(PLAYER_HALF_WIDTH, x))
}

function movePlayer(x: number, input: GameInput, dt: number): number {
  const reach = PLAYER_SPEED * dt
  if (input.direction !== 0) return clampToField(x + input.direction * reach)
  if (input.targetX === null) return x
  // A pointer can move faster than the ship, which still has to fly there.
  const distance = input.targetX - x
  return clampToField(x + Math.sign(distance) * Math.min(Math.abs(distance), reach * 2))
}

function spawnItem(state: GameState, random: () => number): FallingItem {
  const pace = 1 + state.elapsed / GAME_SECONDS
  const roll = random()
  const kind: FallingKind = roll < 0.1 ? 'comet' : roll < 0.38 ? 'rock' : 'star'
  const speed = (kind === 'comet' ? 200 : 110 + random() * 60) * pace
  return { id: state.nextId, kind, x: ITEM_RADIUS + random() * (FIELD.width - 2 * ITEM_RADIUS), y: -ITEM_RADIUS, speed }
}

export function stepGame(
  state: GameState,
  frameSeconds: number,
  input: GameInput,
  random: () => number = Math.random,
): GameState {
  if (state.over) return state
  // A hidden tab pauses frames; a huge gap shouldn't teleport everything.
  const dt = Math.min(LONGEST_FRAME, Math.max(0, frameSeconds))
  const playerX = movePlayer(state.playerX, input, dt)
  let { score, lives, spawnIn, nextId } = state
  const elapsed = state.elapsed + dt
  const items: FallingItem[] = []

  for (const item of state.items) {
    const y = item.y + item.speed * dt
    const reachedShip = y + ITEM_RADIUS >= PLAYER_Y && y - ITEM_RADIUS <= PLAYER_Y + 14
    if (reachedShip && Math.abs(item.x - playerX) <= PLAYER_HALF_WIDTH + ITEM_RADIUS) {
      if (item.kind === 'rock') lives -= 1
      else score += POINTS[item.kind]
    } else if (y - ITEM_RADIUS <= FIELD.height) {
      items.push({ ...item, y })
    }
  }

  spawnIn -= dt
  if (spawnIn <= 0) {
    items.push(spawnItem({ ...state, elapsed, nextId }, random))
    nextId += 1
    spawnIn = Math.max(0.28, 0.7 - elapsed / 60)
  }

  return { playerX, items, score, lives, elapsed, spawnIn, nextId, over: lives <= 0 || elapsed >= GAME_SECONDS }
}

const BEST_SCORE_KEY = 'pathfinder-comet-best'

export function loadBestScore(): number {
  try {
    const best = Number(localStorage.getItem(BEST_SCORE_KEY))
    return Number.isInteger(best) && best > 0 ? best : 0
  } catch {
    return 0
  }
}

// Saves the score if it beats the record, and returns the record either way.
export function recordScore(score: number): number {
  const best = Math.max(score, loadBestScore())
  try {
    localStorage.setItem(BEST_SCORE_KEY, String(best))
  } catch {
    // Storage unavailable: the record just lasts for this visit.
  }
  return best
}
