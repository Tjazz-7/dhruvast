// Where the roadmap canvas looks, in React Flow's terms: the canvas is shifted
// by (x, y) pixels and scaled by zoom, so a point p on the roadmap appears on
// screen at p * zoom + shift.
export type Viewport = { x: number; y: number; zoom: number }
export type Rect = { x: number; y: number; width: number; height: number }

// Space kept between a step and the edge of the canvas when it's brought into view.
export const VIEW_MARGIN = 40

// The first view of a roadmap: as wide as the canvas allows without shrinking
// below a readable size, centered, and starting from the top — a long roadmap
// is then scrolled like a page instead of squeezed into one screen.
export function topFrame(bounds: Rect, paneWidth: number, minZoom: number): Viewport {
  const zoom = Math.min(1, Math.max(minZoom, paneWidth / (bounds.width + 120)))
  return {
    x: (paneWidth - bounds.width * zoom) / 2 - bounds.x * zoom,
    y: VIEW_MARGIN - bounds.y * zoom,
    zoom,
  }
}

// Moves the view the least it can so a step is fully on screen, keeping the
// zoom — or doesn't move it at all if the step is already visible. A step too
// big for the canvas is lined up with the top or left edge.
export function revealRect(view: Viewport, rect: Rect, paneWidth: number, paneHeight: number): Viewport {
  const along = (shift: number, start: number, size: number, pane: number) => {
    const top = start * view.zoom + shift
    const bottom = (start + size) * view.zoom + shift
    if (top < VIEW_MARGIN || bottom - top > pane - 2 * VIEW_MARGIN) return shift + (VIEW_MARGIN - top)
    if (bottom > pane - VIEW_MARGIN) return shift - (bottom - (pane - VIEW_MARGIN))
    return shift
  }
  return {
    x: along(view.x, rect.x, rect.width, paneWidth),
    y: along(view.y, rect.y, rect.height, paneHeight),
    zoom: view.zoom,
  }
}
