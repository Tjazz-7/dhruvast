import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  Background,
  Controls,
  MarkerType,
  ReactFlow,
  ReactFlowProvider,
  useNodesInitialized,
  useReactFlow,
  useNodesState,
  useStore,
  type Edge,
  type Node,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import ConfirmButton from '../components/ConfirmButton'
import { layoutRoadmap } from '../roadmap/layout'
import {
  createExampleRoadmap,
  createRoadmap,
  goalOf,
  insertOnLink,
  ownResources,
  loadRoadmap,
  saveRoadmap,
  type Roadmap,
} from '../roadmap/model'
import RoadmapEdge, { type RoadmapEdgeData } from '../roadmap/RoadmapEdge'
import RoadmapNode, { type RoadmapNodeData } from '../roadmap/RoadmapNode'
import StepPanel from '../roadmap/StepPanel'
import { revealRect, topFrame, type Rect } from '../roadmap/viewport'
import { useStudy } from '../study/context'
import { minutesByStep } from '../study/progress'
import { readJson, writeJson } from '../study/sessions'
import { roadmapSubject } from '../study/subjects'
import './RoadmapPage.css'

const MIN_READABLE_ZOOM = 0.75
const TIP_KEY = 'pathfinder-roadmap-tip-hidden'
// Matches the stylesheet's breakpoint, where the details move below the map.
const STACKED_LAYOUT = '(max-width: 900px)'
const nodeTypes = { roadmapStep: RoadmapNode }
const edgeTypes = { roadmap: RoadmapEdge }

function RoadmapPage() {
  const [searchParams] = useSearchParams()
  const [roadmap, setRoadmap] = useState<Roadmap | null>(loadRoadmap)
  // View is for studying; Edit shows the tools for changing the roadmap. A
  // real user found everything at once overwhelming (2026-11-29). A roadmap
  // the student is building themselves, with no resources yet, opens in Edit.
  const [editing, setEditing] = useState(() => roadmap !== null && isBeingBuilt(roadmap))
  // Home links to "?step=<id>" so the step to study next opens already selected.
  const [selectedId, setSelectedId] = useState<string | null>(() => {
    const requested = searchParams.get('step')
    return requested && roadmap?.steps.some((s) => s.id === requested) ? requested : null
  })

  // Each step's details open at the top, not wherever the last step was scrolled to.
  // On a narrow screen they sit below the map, so the page also scrolls to them.
  const panelRef = useRef<HTMLElement>(null)
  useEffect(() => {
    panelRef.current?.scrollTo?.({ top: 0 })
    if (selectedId && window.matchMedia?.(STACKED_LAYOUT).matches) {
      panelRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' })
    }
  }, [selectedId])

  // Only ever writes a roadmap, never "no roadmap": if a saved roadmap can't be
  // read, opening this page must not erase it. Deleting happens only through
  // "Start a new roadmap".
  useEffect(() => {
    if (roadmap) saveRoadmap(roadmap)
  }, [roadmap])

  if (!roadmap) {
    return (
      <RoadmapStart
        onCreate={(created) => {
          setRoadmap(created)
          setEditing(isBeingBuilt(created))
          setSelectedId(null)
        }}
      />
    )
  }

  const selectedStep = roadmap.steps.find((step) => step.id === selectedId) ?? null

  const startOver = () => {
    saveRoadmap(null)
    setRoadmap(null)
    setSelectedId(null)
  }

  return (
    <div className="roadmap-page">
      <header className="roadmap-header">
        <div>
          <p className="roadmap-eyebrow">Your roadmap</p>
          <h1>{goalOf(roadmap) || 'Untitled goal'}</h1>
        </div>
        <div className="roadmap-header-actions">
          <div className="roadmap-mode" role="group" aria-label="Roadmap mode">
            <button type="button" aria-pressed={!editing} onClick={() => setEditing(false)}>
              View
            </button>
            <button type="button" aria-pressed={editing} onClick={() => setEditing(true)}>
              Edit
            </button>
          </div>
          <ConfirmButton
            className="roadmap-secondary"
            message="Start over? Your current roadmap will be deleted. Logged study time stays."
            confirmLabel="Delete and start over"
            onConfirm={startOver}
          >
            Start a new roadmap
          </ConfirmButton>
        </div>
      </header>

      <div className={`roadmap-workspace${selectedStep ? ' has-panel' : ''}${editing ? ' is-editing' : ''}`}>
        <div className="roadmap-canvas">
          {!selectedStep && <RoadmapTip editing={editing} />}
          <ReactFlowProvider>
            <RoadmapCanvas
              roadmap={roadmap}
              selectedId={selectedId}
              editing={editing}
              onSelect={setSelectedId}
              onInsert={(linkId, kind) => {
                const result = insertOnLink(roadmap, linkId, kind)
                setRoadmap(result.roadmap)
                setSelectedId(result.newStepId)
              }}
            />
          </ReactFlowProvider>
        </div>
        {selectedStep && (
          <aside ref={panelRef} className="roadmap-panel" aria-label="Step details">
            <StepPanel
              roadmap={roadmap}
              selectedStep={selectedStep}
              studySubject={roadmapSubject() ?? (goalOf(roadmap) || 'My roadmap')}
              editing={editing}
              onEdit={() => setEditing(true)}
              onChange={setRoadmap}
              onSelect={setSelectedId}
            />
          </aside>
        )}
      </div>
    </div>
  )
}

// A roadmap the student is still building: no step has any resources yet.
function isBeingBuilt(roadmap: Roadmap): boolean {
  return roadmap.steps.every((step) => step.resources.length === 0)
}

// One line over the map instead of a panel of instructions; hidden for good
// once the student says they've got it.
function RoadmapTip({ editing }: { editing: boolean }) {
  const [hidden, setHidden] = useState(() => readJson(TIP_KEY) === true)
  if (hidden) return null
  return (
    <p className="roadmap-tip">
      <span>
        {editing ? (
          <>
            Click <strong>+</strong> on an arrow to add a step. Click a step to rename it, change its resources, or
            delete it.
          </>
        ) : (
          <>
            Click a step to see its resources and study it. Switch to <strong>Edit</strong> to change the roadmap.
          </>
        )}
      </span>
      <button
        type="button"
        onClick={() => {
          writeJson(TIP_KEY, true)
          setHidden(true)
        }}
      >
        Got it
      </button>
    </p>
  )
}

type RoadmapCanvasProps = {
  roadmap: Roadmap
  selectedId: string | null
  editing: boolean
  onSelect: (stepId: string | null) => void
  onInsert: (linkId: string, kind: 'step' | 'decision') => void
}

function RoadmapCanvas({ roadmap, selectedId, editing, onSelect, onInsert }: RoadmapCanvasProps) {
  const { sessions } = useStudy()
  const studiedByStep = useMemo(() => minutesByStep(sessions), [sessions])
  const { getNode, getNodes, getNodesBounds, getViewport, setViewport } = useReactFlow()
  const layout = useMemo(() => layoutRoadmap(roadmap), [roadmap])

  // React Flow keeps its size measurements on the node objects it's given, so
  // the steps live in its own node state and each update carries the previous
  // node's fields forward. Rebuilding them from scratch would drop those
  // measurements, and React Flow could then never frame the roadmap.
  const [nodes, setNodes, onNodesChange] = useNodesState<Node>([])
  useEffect(() => {
    setNodes((previous) => {
      const previousById = new Map(previous.map((node) => [node.id, node]))
      return roadmap.steps.map((step) => ({
        ...previousById.get(step.id),
        id: step.id,
        type: 'roadmapStep',
        position: layout.positions.get(step.id) ?? { x: 0, y: 0 },
        selected: step.id === selectedId,
        data: {
          kind: step.kind,
          title: step.title,
          resourceCount: ownResources(step).length,
          focus: step.focus ?? false,
          studiedMinutes: studiedByStep.get(step.id) ?? 0,
          disconnected: layout.disconnectedIds.has(step.id),
        } satisfies RoadmapNodeData,
      }))
    })
  }, [roadmap, layout, selectedId, studiedByStep, setNodes])

  const edges: Edge[] = useMemo(
    () =>
      roadmap.links.map((link) => ({
        id: link.id,
        source: link.from,
        target: link.to,
        type: 'roadmap',
        selectable: false,
        focusable: false,
        markerEnd: { type: MarkerType.ArrowClosed, width: 16, height: 16 },
        data: {
          label: link.label,
          isLoop: layout.loopLinkIds.has(link.id),
          route: layout.routes.get(link.id),
          onInsert,
          editing,
        } satisfies RoadmapEdgeData,
      })),
    [roadmap, layout, onInsert, editing],
  )

  // Frames a roadmap once, when it first opens (or a different roadmap
  // replaces it): readable width, from the top. Editing it afterwards never
  // moves the view back to the top. Waits until every step has been measured,
  // otherwise the frame is computed from zero-size boxes and comes out wrong.
  // It jumps there rather than gliding: on a phone the page's scrollbar goes
  // away just after, resizing the map, and that cut a glide short and left
  // the roadmap off the left edge (found in a cold-user test, 2026-11-30).
  const roadmapKey = roadmap.steps.find((step) => step.kind === 'start')?.id ?? ''
  const framedFor = useRef<string | null>(null)
  const nodesMeasured = useNodesInitialized()
  const paneWidth = useStore((state) => state.width)
  const paneHeight = useStore((state) => state.height)

  // The selected step's box on the roadmap, once React Flow has measured it.
  const selectedRect = useCallback((): Rect | null => {
    const node = selectedId ? getNode(selectedId) : undefined
    if (!node?.measured?.width || !node.measured.height) return null
    return { ...node.position, width: node.measured.width, height: node.measured.height }
  }, [selectedId, getNode])

  useEffect(() => {
    if (!nodesMeasured || paneWidth === 0 || framedFor.current === roadmapKey) return
    const frame = requestAnimationFrame(() => {
      framedFor.current = roadmapKey
      const top = topFrame(getNodesBounds(getNodes()), paneWidth, MIN_READABLE_ZOOM)
      // A step opened from Home may sit further down: show it too.
      const rect = selectedRect()
      setViewport(rect ? revealRect(top, rect, paneWidth, paneHeight) : top)
    })
    return () => cancelAnimationFrame(frame)
  }, [roadmapKey, nodesMeasured, paneWidth, paneHeight, selectedRect, getNodes, getNodesBounds, setViewport])

  // After that, selecting a step — including one just added — brings it into
  // view only if it's off screen, moving the view as little as possible.
  useEffect(() => {
    if (!nodesMeasured || framedFor.current !== roadmapKey) return
    const frame = requestAnimationFrame(() => {
      const rect = selectedRect()
      if (!rect) return
      const view = getViewport()
      const next = revealRect(view, rect, paneWidth, paneHeight)
      if (next.x !== view.x || next.y !== view.y) setViewport(next, { duration: 300 })
    })
    return () => cancelAnimationFrame(frame)
  }, [layout, nodesMeasured, roadmapKey, selectedRect, paneWidth, paneHeight, getViewport, setViewport])

  return (
    <ReactFlow
      nodes={nodes}
      edges={edges}
      nodeTypes={nodeTypes}
      edgeTypes={edgeTypes}
      onNodesChange={onNodesChange}
      colorMode="dark"
      nodesDraggable={false}
      nodesConnectable={false}
      deleteKeyCode={null}
      onNodeClick={(_, node) => onSelect(node.id)}
      onPaneClick={() => onSelect(null)}
      panOnScroll
      minZoom={0.3}
    >
      <Background />
      <Controls showInteractive={false} />
    </ReactFlow>
  )
}

function RoadmapStart({ onCreate }: { onCreate: (roadmap: Roadmap) => void }) {
  const [goal, setGoal] = useState('')
  const [error, setError] = useState('')

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    if (!goal.trim()) {
      setError('Write a goal first, like “Understand how compilers work”.')
      return
    }
    onCreate(createRoadmap(goal.trim()))
  }

  return (
    <div className="roadmap-start">
      <p className="roadmap-eyebrow">Your roadmap</p>
      <h1>Where do you want to end up?</h1>
      <p className="roadmap-start-sub">
        The quickest way is to <Link to="/goals">describe your goal</Link> and get a full roadmap of
        topics and free resources. Or name a goal here and build the path yourself.
      </p>
      <form className="roadmap-start-form" onSubmit={handleSubmit}>
        <input
          value={goal}
          placeholder="e.g. Understand how compilers work"
          aria-label="Your goal"
          onChange={(event) => {
            setGoal(event.target.value)
            setError('')
          }}
        />
        <button type="submit" className="roadmap-primary">
          Create roadmap
        </button>
      </form>
      {error && <p className="roadmap-start-error">{error}</p>}
      <button type="button" className="roadmap-link" onClick={() => onCreate(createExampleRoadmap())}>
        Or explore an example: Understand recursion
      </button>
    </div>
  )
}

export default RoadmapPage
