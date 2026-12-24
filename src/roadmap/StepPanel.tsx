import { useEffect, useState, type FormEvent } from 'react'
import {
  deleteStep,
  disconnectedSteps,
  newId,
  outgoingLinks,
  setLink,
  stepsCutOffBy,
  stepsRemovedByDelete,
  updateStep,
  type ResourceKind,
  type Roadmap,
  type RoadmapLink,
  type RoadmapStep,
  type StepKind,
} from './model'
import ConfirmButton from '../components/ConfirmButton'
import TopicPlanet from '../components/TopicPlanet'
import { coursesForStep, findUniversity, type University } from '../library/universities'
import { loadProfile, PROFILE_CHANGED, universityLinks } from '../profile/profile'
import {
  findSubject,
  goalFromStatement,
  loadGoal,
  planRoadmap,
  planTopics,
  saveGoal,
  type GoalInput,
} from '../library/planner'
import { useStudy } from '../study/context'
import { formatMinutes, minutesByStep } from '../study/progress'
import { SESSION_LENGTHS } from '../study/sessions'
import {
  LEARNING_MODES,
  groupByMode,
  loadPreferredMode,
  modesOf,
  savePreferredMode,
  type LearningMode,
} from './modes'
import { normalizeUrl } from './url'
import './StepPanel.css'

const KIND_LABELS: Record<StepKind, string> = {
  start: 'Start',
  step: 'Step',
  decision: 'Decision',
  end: 'Goal',
}

const RESOURCE_KIND_LABELS: Record<ResourceKind, string> = {
  course: 'Free course',
  book: 'Book',
  paper: 'Paper',
  video: 'Video',
  interactive: 'Interactive',
  article: 'Article',
  other: 'Other',
}

type StepPanelProps = {
  roadmap: Roadmap
  selectedStep: RoadmapStep
  // The subject this roadmap's study sessions count toward.
  studySubject: string
  // View shows the step for studying; Edit adds the tools for changing it.
  editing: boolean
  onEdit: () => void
  onChange: (roadmap: Roadmap) => void
  onSelect: (stepId: string | null) => void
}

function StepPanel({ roadmap, selectedStep, studySubject, editing, onEdit, onChange, onSelect }: StepPanelProps) {
  const step = selectedStep
  const links = outgoingLinks(roadmap, step.id)

  const alsoRemoved = stepsRemovedByDelete(roadmap, step.id) - 1
  const handleDelete = () => {
    onChange(deleteStep(roadmap, step.id))
    onSelect(null)
  }

  const branchTargets = roadmap.steps.filter((s) => s.kind !== 'start' && s.id !== step.id)
  const isDisconnected = disconnectedSteps(roadmap).some((s) => s.id === step.id)

  return (
    <div className="step-panel">
      <div className="step-panel-header">
        <span className={`step-panel-kind step-panel-kind-${step.kind}`}>{KIND_LABELS[step.kind]}</span>
        {step.kind === 'step' && <TopicPlanet seed={step.id} size={56} />}
        <button type="button" className="step-panel-close" onClick={() => onSelect(null)}>
          Close
        </button>
      </div>

      {editing ? (
        <label className="step-panel-field">
          <span>{step.kind === 'end' ? 'Your goal' : step.kind === 'decision' ? 'Question' : 'Name'}</span>
          <input
            value={step.title}
            placeholder={step.kind === 'decision' ? 'e.g. Comfortable with loops?' : 'Name this step'}
            onChange={(event) => onChange(updateStep(roadmap, step.id, { title: event.target.value }))}
          />
        </label>
      ) : (
        <div className="step-panel-field">
          {step.kind === 'end' && <span>Your goal</span>}
          <h2 className="step-panel-title">{step.title || 'Untitled step'}</h2>
        </div>
      )}

      {isDisconnected && (
        <p className="step-panel-hint step-panel-notice" role="note">
          <strong>Not connected.</strong> Nothing on your path leads here, so it’s set aside on the right. To bring
          it back, open a decision and choose it under “Leads to”, or delete it.
        </p>
      )}

      {step.kind === 'end' && editing && (
        <GoalRebuild
          goalTitle={step.title}
          onRebuild={(goal) => {
            saveGoal(goal)
            onChange(planRoadmap(goal))
            onSelect(null)
          }}
        />
      )}

      {step.kind === 'step' && (
        <>
          <StudyControls key={`study-${step.id}`} step={step} />
          {editing ? (
            <label className="step-panel-field">
              <span>Why it matters</span>
              <textarea
                rows={3}
                value={step.description}
                placeholder="What will this unlock? What's surprising or beautiful about it?"
                onChange={(event) =>
                  onChange(updateStep(roadmap, step.id, { description: event.target.value }))
                }
              />
            </label>
          ) : (
            step.description.trim() && (
              <div className="step-panel-field">
                <span>Why it matters</span>
                <WhyItMatters key={step.id} text={step.description} />
              </div>
            )
          )}
          <ResourceList
            key={step.id}
            step={step}
            subject={studySubject}
            editing={editing}
            onChange={(resources) => onChange(updateStep(roadmap, step.id, { resources }))}
          />
        </>
      )}

      {step.kind === 'decision' && (
        <section className="step-panel-section">
          <h3>Branches</h3>
          {editing ? (
            <>
              {links.map((link) => (
                <BranchEditor
                  key={link.id}
                  roadmap={roadmap}
                  link={link}
                  targets={branchTargets}
                  onChange={onChange}
                />
              ))}
              <p className="step-panel-hint">
                Point a branch back to an earlier step to make a loop, like "Not yet → practice → try
                again".
              </p>
            </>
          ) : (
            <ul className="step-panel-branches">
              {links.map((link) => (
                <li key={link.id}>
                  <strong>{link.label || 'Next'}</strong> →{' '}
                  {roadmap.steps.find((s) => s.id === link.to)?.title || 'Untitled step'}
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {!editing && step.kind !== 'start' && (
        <button type="button" className="step-panel-edit-link" onClick={onEdit}>
          Edit this {KIND_LABELS[step.kind].toLowerCase()}
        </button>
      )}

      {editing && (step.kind === 'step' || step.kind === 'decision') && (
        <ConfirmButton
          className="step-panel-delete"
          needsConfirm={alsoRemoved > 0}
          message={`Deleting this ${KIND_LABELS[step.kind].toLowerCase()} also removes ${alsoRemoved} step${
            alsoRemoved === 1 ? '' : 's'
          } that only its other branch leads to.`}
          confirmLabel="Delete anyway"
          onConfirm={handleDelete}
        >
          Delete {KIND_LABELS[step.kind].toLowerCase()}
        </ConfirmButton>
      )}
    </div>
  )
}

const MAX_RESOURCE_TITLE = 120

// This step at the student's own university. For a university Dhruvast knows,
// the real courses that teach it; for any other, web searches for them.
// Without a university in the profile, one line says where to add it.
function AtYourUniversity({ topic }: { topic: string }) {
  const [{ university, universityId }, setProfile] = useState(loadProfile)
  useEffect(() => {
    const update = () => setProfile(loadProfile())
    window.addEventListener(PROFILE_CHANGED, update)
    return () => window.removeEventListener(PROFILE_CHANGED, update)
  }, [])
  if (!university) {
    return (
      <p className="step-panel-hint step-panel-university-hint">
        Add your university under <strong>Your profile</strong> to find this topic’s courses and professors there.
      </p>
    )
  }
  const known = findUniversity(universityId)
  if (known) return <KnownUniversityCourses university={known} topic={topic} />

  const links = universityLinks(university, topic)
  if (links.length === 0) return null
  return (
    <section className="step-panel-mode-group step-panel-university" aria-label={`At ${university}`}>
      <h4>At {university}</h4>
      <p className="step-panel-hint">Web searches for who teaches this at your university, and what they’ve shared.</p>
      <ul className="step-panel-university-links">
        {links.map((link) => (
          <li key={link.url}>
            <a href={link.url} target="_blank" rel="noopener noreferrer">
              {link.label}
            </a>
          </li>
        ))}
      </ul>
    </section>
  )
}

function KnownUniversityCourses({ university, topic }: { university: University; topic: string }) {
  const courses = coursesForStep(university, topic)
  return (
    <section className="step-panel-mode-group step-panel-university" aria-label={`At ${university.name}`}>
      <h4>At {university.name}</h4>
      {courses.length === 0 ? (
        <p className="step-panel-hint">
          No course here is matched to this step yet.{' '}
          <a href={university.catalogUrl} target="_blank" rel="noopener noreferrer">
            Browse all its CS courses
          </a>
          .
        </p>
      ) : (
        <>
          <p className="step-panel-hint">Courses that teach this. Pick a term to see who’s teaching it.</p>
          <ul className="step-panel-courses">
            {courses.map(({ course, explorerUrl }) => (
              <li key={course.code}>
                <span className="step-panel-course-name">
                  <strong>{course.code}</strong> {course.name}
                </span>
                <span className="step-panel-course-links">
                  <a href={explorerUrl} target="_blank" rel="noopener noreferrer">
                    Terms and instructors
                  </a>
                  {course.website && (
                    <a href={course.website} target="_blank" rel="noopener noreferrer">
                      Course website
                    </a>
                  )}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}

// Rewriting the goal at the bottom of the roadmap offers to rebuild the whole
// roadmap around it, the way the Goals page does. It asks first, because a
// rebuild replaces every step, and it isn't triggered on each keystroke.
// One branch of a decision: its answer and where it leads. Re-pointing a branch can leave steps with no way in; then it
// asks first, naming them, rather than quietly cutting them off.
function BranchEditor({
  roadmap,
  link,
  targets,
  onChange,
}: {
  roadmap: Roadmap
  link: RoadmapLink
  targets: RoadmapStep[]
  onChange: (roadmap: Roadmap) => void
}) {
  const [pending, setPending] = useState<{ roadmap: Roadmap; target: string; cutOff: string[] } | null>(null)

  const chooseTarget = (to: string) => {
    const next = setLink(roadmap, link.id, { to })
    const cutOff = stepsCutOffBy(roadmap, next).map((s) => s.title || 'Untitled step')
    if (cutOff.length === 0) onChange(next)
    else setPending({ roadmap: next, target: targets.find((t) => t.id === to)?.title ?? 'that step', cutOff })
  }

  return (
    <div className="step-panel-branch">
      <label className="step-panel-field">
        <span>Answer</span>
        <input value={link.label} onChange={(event) => onChange(setLink(roadmap, link.id, { label: event.target.value }))} />
      </label>
      <label className="step-panel-field">
        <span>Leads to</span>
        <select value={link.to} onChange={(event) => chooseTarget(event.target.value)}>
          {targets.map((target) => (
            <option key={target.id} value={target.id}>
              {target.title || 'Untitled step'}
            </option>
          ))}
        </select>
      </label>
      {pending && (
        <div className="confirm" role="group" aria-label="Confirm">
          <p className="confirm-message">
            Pointing this branch to “{pending.target}” leaves {pending.cutOff.map((t) => `“${t}”`).join(', ')} with
            no way in. {pending.cutOff.length === 1 ? 'It' : 'They'}’ll be set aside, marked “Not connected”; nothing is
            deleted.
          </p>
          <div className="confirm-actions">
            <button
              type="button"
              className="confirm-yes"
              autoFocus
              onClick={() => {
                onChange(pending.roadmap)
                setPending(null)
              }}
            >
              Change it
            </button>
            <button type="button" className="confirm-no" onClick={() => setPending(null)}>
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

// Long enough to need more than three lines on a phone.
const LONG_WHY = 140

// Three lines, and "More" for the rest, so the resources stay near the top.
function WhyItMatters({ text }: { text: string }) {
  const [expanded, setExpanded] = useState(false)
  const long = text.length > LONG_WHY
  return (
    <>
      <p className={`step-panel-why${long && !expanded ? ' is-clamped' : ''}`}>{text}</p>
      {long && (
        <button type="button" className="step-panel-more" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
          {expanded ? 'Less' : 'More'}
        </button>
      )}
    </>
  )
}

function GoalRebuild({ goalTitle, onRebuild }: { goalTitle: string; onRebuild: (goal: GoalInput) => void }) {
  const saved = loadGoal()
  const statement = goalTitle.trim()
  if (!statement || statement === saved?.statement) return null

  const goal = goalFromStatement(statement, saved)
  if (!goal) {
    return (
      <section className="step-panel-rebuild" aria-label="Rebuild roadmap">
        <p className="step-panel-hint">
          No subject in the library matches this goal yet, so your steps stay as they are. Name a topic — like
          “graphs” or “neural networks” — and Dhruvast can rebuild the roadmap around it.
        </p>
      </section>
    )
  }

  const { topics, focusIds } = planTopics(goal)
  const subject = findSubject(goal.subjectId)!
  const focus = topics.filter((t) => focusIds.has(t.id)).map((t) => t.title)

  return (
    <section className="step-panel-rebuild" aria-label="Rebuild roadmap">
      <h3>Rebuild the roadmap around this goal?</h3>
      <p className="step-panel-hint">
        {topics.length} topic{topics.length === 1 ? '' : 's'} from <strong>{subject.title}</strong>
        {focus.length > 0 ? <>, built around <strong>{focus.join(', ')}</strong></> : ''}.
      </p>
      <ConfirmButton
        className="step-panel-button primary"
        message={`Rebuild the roadmap for “${goal.statement}”? This replaces your current steps. Study time you’ve logged stays in your Study log.`}
        confirmLabel="Rebuild it"
        onConfirm={() => onRebuild(goal)}
      >
        Rebuild roadmap
      </ConfirmButton>
      <p className="step-panel-hint">Replaces your current steps. Logged study time stays.</p>
    </section>
  )
}

function StudyControls({ step }: { step: RoadmapStep }) {
  const { active, stop, sessions, openStartDialog } = useStudy()
  const studied = minutesByStep(sessions).get(step.id) ?? 0

  return (
    <section className="step-panel-study">
      {active?.stepId === step.id ? (
        <>
          <p className="step-panel-study-status">Studying this step now — the timer is in the sidebar.</p>
          <button type="button" className="step-panel-button" onClick={stop}>
            Stop and save
          </button>
        </>
      ) : (
        <>
          <button
            type="button"
            className="step-panel-button primary"
            disabled={active !== null}
            onClick={() => openStartDialog({ source: 'roadmap', stepId: step.id })}
          >
            Start studying
          </button>
          {active && <p className="step-panel-hint">Finish your current session in the sidebar first.</p>}
        </>
      )}
      <p className="step-panel-hint">
        {studied > 0 ? `${formatMinutes(studied)} studied so far.` : 'Not studied yet.'} Time here counts in
        your Study log.
      </p>
    </section>
  )
}

function ResourceList({
  step,
  subject,
  editing,
  onChange,
}: {
  step: RoadmapStep
  subject: string
  editing: boolean
  onChange: (resources: RoadmapStep['resources']) => void
}) {
  // Where a student adds a resource, which View mode doesn't show.
  const addHint = editing ? 'add one below' : 'switch to Edit to add one'
  const { active, start } = useStudy()
  const [preferred, setPreferred] = useState<LearningMode | null>(loadPreferredMode)
  const [title, setTitle] = useState('')
  const [url, setUrl] = useState('')
  const [kind, setKind] = useState<ResourceKind>('article')
  const [error, setError] = useState('')

  const choosePreferred = (mode: LearningMode | null) => {
    setPreferred(mode)
    savePreferredMode(mode)
  }
  // Resources picked for the student's purpose come first and related ones
  // last; the learning-mode groups in between hold the step's general ones.
  const forGoal = step.resources.filter((r) => r.section === 'goal')
  const related = step.resources.filter((r) => r.section === 'related')
  const general = step.resources.filter((r) => r.section !== 'goal' && r.section !== 'related')
  const groups = groupByMode(general, preferred)
  // What the step offers counts its purpose picks too: a building project
  // listed "For building projects" is something to try.
  const offered = modesOf([...forGoal, ...general])
  const missing = LEARNING_MODES.filter((m) => m.mode !== 'course' && !offered.includes(m.mode))

  // Opening a resource is the natural moment to start the clock, so this does
  // both — unless a session is already running, which keeps running.
  const openAndStudy = (resourceUrl: string) => {
    window.open(resourceUrl, '_blank', 'noopener,noreferrer')
    if (!active) start({ subject, plannedMinutes: SESSION_LENGTHS[0], stepId: step.id, stepTitle: step.title })
  }

  const renderList = (resources: RoadmapStep['resources']) => (
    <ul className="step-panel-resources">
      {resources.map((resource) => (
        <ResourceItem
          key={resource.id}
          resource={resource}
          sessionRunning={active !== null}
          onOpen={() => openAndStudy(resource.url)}
          onRemove={editing ? () => onChange(step.resources.filter((r) => r.id !== resource.id)) : undefined}
        />
      ))}
    </ul>
  )

  const handleAdd = (event: FormEvent) => {
    event.preventDefault()
    const href = normalizeUrl(url)
    if (!title.trim()) {
      setError('Give the resource a name.')
      return
    }
    if (title.trim().length > MAX_RESOURCE_TITLE) {
      setError(`Keep the name under ${MAX_RESOURCE_TITLE} characters.`)
      return
    }
    if (!href) {
      setError('That link doesn’t look like a web address.')
      return
    }
    if (step.resources.some((r) => r.url === href)) {
      setError('That link is already on this step.')
      return
    }
    onChange([...step.resources, { id: newId(), title: title.trim(), url: href, kind }])
    setTitle('')
    setUrl('')
    setError('')
  }

  return (
    <section className="step-panel-section">
      <h3>Resources</h3>
      {forGoal.length > 0 && (
        <div className="step-panel-mode-group step-panel-for-goal">
          <h4>{forGoal[0].note ?? 'For your goal'}</h4>
          {renderList(forGoal)}
        </div>
      )}
      {general.length === 0 ? (
        forGoal.length === 0 && (
          <p className="step-panel-hint">
            {editing
              ? 'No resources yet. Add a course, paper, video, or interactive tool below.'
              : 'No resources yet. Switch to Edit to add a course, paper, video, or interactive tool.'}
          </p>
        )
      ) : (
        <>
          <div className="step-panel-modes" role="group" aria-label="Learn your way">
            <span>Show:</span>
            <button type="button" aria-pressed={preferred === null} onClick={() => choosePreferred(null)}>
              Any
            </button>
            {LEARNING_MODES.map(({ mode, label, hint }) => (
              <button
                key={mode}
                type="button"
                title={hint}
                aria-pressed={preferred === mode}
                onClick={() => choosePreferred(mode)}
              >
                {label}
              </button>
            ))}
          </div>
          {groups.map((group) => (
            <div key={group.mode} className={`step-panel-mode-group mode-${group.mode}`}>
              <h4>
                {group.label}
                {preferred === group.mode && <span className="step-panel-mode-pick">your pick</span>}
              </h4>
              {renderList(group.resources)}
            </div>
          ))}
          {preferred && !offered.includes(preferred) && (
            <p className="step-panel-hint">
              This step has no “{LEARNING_MODES.find((m) => m.mode === preferred)?.label}” resource yet, so the
              other options are shown. {editing ? 'You can add one below.' : 'Switch to Edit to add one.'}
            </p>
          )}
          {!preferred && missing.length > 0 && (
            <p className="step-panel-hint">
              No {missing.map((m) => `“${m.label}”`).join(' or ')} resource here yet — {addHint} if you find a good one.
            </p>
          )}
        </>
      )}

      {/* Folded away so the step's own resources come first; one tap opens it. */}
      <details className="step-panel-further">
        <summary>
          Go further: {related.length > 0 ? 'related topics and ' : ''}your university
        </summary>
        {related.length > 0 && (
          <div className="step-panel-mode-group step-panel-related">
            <h4>Related</h4>
            <p className="step-panel-hint">A look next door, if you want to go a little further.</p>
            {renderList(related)}
          </div>
        )}
        <AtYourUniversity topic={step.title} />
      </details>

      {editing && (
        <form className="step-panel-resource-form" onSubmit={handleAdd}>
          <input
            aria-label="Resource name"
            value={title}
            placeholder="Resource name"
            onChange={(e) => setTitle(e.target.value)}
          />
          <input
            aria-label="Resource link"
            value={url}
            placeholder="Link (e.g. ocw.mit.edu/...)"
            onChange={(e) => setUrl(e.target.value)}
          />
          <div className="step-panel-resource-row">
            <select aria-label="Resource type" value={kind} onChange={(e) => setKind(e.target.value as ResourceKind)}>
              {Object.entries(RESOURCE_KIND_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
            <button type="submit" className="step-panel-button primary">
              Add resource
            </button>
          </div>
          {error && <p className="step-panel-error">{error}</p>}
        </form>
      )}
    </section>
  )
}

function ResourceItem({
  resource,
  sessionRunning,
  onOpen,
  onRemove,
}: {
  resource: RoadmapStep['resources'][number]
  sessionRunning: boolean
  onOpen: () => void
  // Only in Edit mode.
  onRemove?: () => void
}) {
  // One slim row: what kind it is, its name, and Open (which also starts a
  // study session). The owner found the boxed cards clunky (2026-11-29).
  return (
    <li>
      <span className="step-panel-resource-main">
        <span className="step-panel-resource-kind">
          {RESOURCE_KIND_LABELS[resource.kind]}
          {resource.section === 'related' && resource.note && ` · from ${resource.note}`}
        </span>
        <a href={resource.url} target="_blank" rel="noopener noreferrer">
          {resource.title}
        </a>
      </span>
      <button
        type="button"
        className="step-panel-study-link"
        aria-label="Open & study"
        title={
          sessionRunning
            ? 'Opens the resource; your current session keeps running'
            : 'Opens the resource and starts a 25-minute session'
        }
        onClick={onOpen}
      >
        Open
      </button>
      {onRemove && (
        <button type="button" className="step-panel-remove" aria-label={`Remove ${resource.title}`} onClick={onRemove}>
          ×
        </button>
      )}
    </li>
  )
}

export default StepPanel
