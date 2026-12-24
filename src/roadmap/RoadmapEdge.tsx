import { BaseEdge, EdgeLabelRenderer, getSmoothStepPath, type EdgeProps } from '@xyflow/react'
import { useState } from 'react'
import type { ArrowRoute } from './layout'
import './RoadmapEdge.css'

export type RoadmapEdgeData = {
  label: string
  isLoop: boolean
  // For loops and arrows that skip rows: a path clear of every step (see layout.ts).
  route?: ArrowRoute
  onInsert: (linkId: string, kind: 'step' | 'decision') => void
  // In View mode the "+" is hidden, so the map is only the path itself.
  editing?: boolean
}

// Leaves the bottom of its step, turns in the gap below that row, runs along
// its lane, and turns in again in the gap above its target; the label sits
// halfway along the lane.
function routedPath(sx: number, sy: number, tx: number, ty: number, route: ArrowRoute): [string, number, number] {
  const { laneX, leaveY, enterY } = route
  const path = `M ${sx} ${sy} L ${sx} ${leaveY} L ${laneX} ${leaveY} L ${laneX} ${enterY} L ${tx} ${enterY} L ${tx} ${ty}`
  return [path, laneX, (leaveY + enterY) / 2]
}

function RoadmapEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  markerEnd,
  data,
}: EdgeProps) {
  const { label, isLoop, route, onInsert, editing = true } = data as RoadmapEdgeData
  const [choosing, setChoosing] = useState(false)
  const [path, centerX, centerY] = route
    ? routedPath(sourceX, sourceY, targetX, targetY, route)
    : getSmoothStepPath({
        sourceX,
        sourceY,
        sourcePosition,
        targetX,
        targetY,
        targetPosition,
        borderRadius: 12,
        offset: 20,
      })
  // A branch's label and "+" sit on the line into the step it leads to,
  // halfway down the gap, so each branch clearly points at its own step.
  const [labelX, labelY] = route ? [centerX, centerY] : [targetX, (sourceY + targetY) / 2]

  const add = (kind: 'step' | 'decision') => {
    setChoosing(false)
    onInsert(id, kind)
  }

  return (
    <>
      <BaseEdge
        path={path}
        markerEnd={markerEnd}
        className={`roadmap-edge${isLoop ? ' roadmap-edge-loop' : ''}`}
      />
      <EdgeLabelRenderer>
        <div
          className="roadmap-edge-label nodrag nopan"
          style={{ transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)` }}
          onKeyDown={(event) => {
            if (event.key === 'Escape') setChoosing(false)
          }}
        >
          {label && <span className="roadmap-edge-branch">{label}</span>}
          {editing && (
            <button
              type="button"
              className="roadmap-edge-insert"
              title="Add a step or decision here"
              aria-label={`Add here${label ? ` on the “${label}” branch` : ''}`}
              aria-expanded={choosing}
              onClick={() => setChoosing((open) => !open)}
            >
              +
            </button>
          )}
          {editing && choosing && (
            <div className="roadmap-edge-choice" role="group" aria-label="Add here">
              <button type="button" autoFocus onClick={() => add('step')}>
                Step
              </button>
              <button type="button" onClick={() => add('decision')}>
                Decision
              </button>
            </div>
          )}
        </div>
      </EdgeLabelRenderer>
    </>
  )
}

export default RoadmapEdge
