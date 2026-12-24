import { Handle, Position, type NodeProps } from '@xyflow/react'
import { popColorOf } from '../fun/art'
import { formatMinutes } from '../study/progress'
import type { StepKind } from './model'
import './RoadmapNode.css'

export type RoadmapNodeData = {
  kind: StepKind
  title: string
  resourceCount: number
  focus: boolean
  studiedMinutes: number
  // Nothing on the path from Start leads here (see layout.ts).
  disconnected: boolean
}

function RoadmapNode({ id, data, selected }: NodeProps) {
  const { kind, title, resourceCount, focus, studiedMinutes, disconnected } = data as RoadmapNodeData
  const meta = [
    resourceCount > 0 ? `${resourceCount} resource${resourceCount === 1 ? '' : 's'}` : null,
    studiedMinutes > 0 ? `${formatMinutes(studiedMinutes)} studied` : null,
  ].filter(Boolean)

  return (
    <div
      className={`roadmap-node roadmap-node-${kind} pop-${popColorOf(id)}${selected ? ' selected' : ''}${focus ? ' focus' : ''}${disconnected ? ' disconnected' : ''}`}
    >
      <Handle type="target" position={Position.Top} className="roadmap-node-handle" />

      {kind === 'decision' && (
        <svg className="roadmap-node-diamond" viewBox="0 0 100 100" preserveAspectRatio="none">
          <polygon points="50,1 99,50 50,99 1,50" vectorEffect="non-scaling-stroke" />
        </svg>
      )}

      <div className="roadmap-node-content">
        {kind === 'end' && <span className="roadmap-node-eyebrow">Goal</span>}
        {disconnected && <span className="roadmap-node-focus">Not connected</span>}
        {focus && <span className="roadmap-node-focus">Your focus</span>}
        <span className="roadmap-node-title">{title || 'Untitled step'}</span>
        {kind === 'step' && meta.length > 0 && <span className="roadmap-node-meta">{meta.join(' · ')}</span>}
      </div>

      <Handle type="source" position={Position.Bottom} className="roadmap-node-handle" />
    </div>
  )
}

export default RoadmapNode
