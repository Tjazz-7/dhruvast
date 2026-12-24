// Small helpers shared by the app's drawn illustrations.

// A number from text that is always the same for the same text, so an
// illustration looks identical every time it's drawn.
export function hashText(text: string): number {
  let hash = 2166136261
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

// The accent hues that sit alongside each theme's base colors.
export const POP_COLORS = ['teal', 'violet', 'amber', 'pink'] as const
export type PopColor = (typeof POP_COLORS)[number]

// The same topic always gets the same hue, wherever it's drawn.
export function popColorOf(seed: string): PopColor {
  return POP_COLORS[(hashText(seed) >>> 7) % POP_COLORS.length]
}

// An SVG path for a four-pointed star with curved sides.
export function starPath(x: number, y: number, radius: number): string {
  const r = Number(radius.toFixed(2))
  return `M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z`
}
