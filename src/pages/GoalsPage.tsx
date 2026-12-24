import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import ConfirmButton from '../components/ConfirmButton'
import { goalSpecifics } from '../library/goalSpecifics'
import {
  LEVELS,
  clearGoal,
  findSubject,
  loadGoal,
  planRoadmap,
  planTopics,
  purposeSteps,
  saveGoal,
  suggestPurpose,
  suggestSubject,
  type GoalInput,
} from '../library/planner'
import { purposesFor, type PurposeId } from '../library/purposes'
import { SUBJECTS, categoriesOf, type Level } from '../library/subjects'
import { createRoadmap, loadRoadmap, ownResources, saveRoadmap, type Resource } from '../roadmap/model'
import { LEARNING_MODES, modesOf } from '../roadmap/modes'
import './GoalsPage.css'

function GoalsPage() {
  const navigate = useNavigate()
  const [savedGoal] = useState(loadGoal)
  const [statement, setStatement] = useState(savedGoal?.statement ?? '')
  // A saved subject stays only if the student chose it themselves; otherwise
  // the goal's wording decides, as it does while typing. Treating every saved
  // subject as chosen kept DSA selected for "Learn SQL" (2026-11-10).
  const [subjectPickedByHand, setSubjectPickedByHand] = useState(savedGoal?.subjectChosen === true)
  const [subjectId, setSubjectId] = useState<string | null>(() =>
    savedGoal ? (savedGoal.subjectChosen ? savedGoal.subjectId : suggestSubject(savedGoal.statement)) : null,
  )
  const [startLevel, setStartLevel] = useState<Level>(savedGoal?.startLevel ?? 1)
  const [targetLevel, setTargetLevel] = useState<Level>(savedGoal?.targetLevel ?? 2)
  const [categories, setCategories] = useState<string[]>(savedGoal?.categories ?? [])
  // What the student chose the roadmap is for: a purpose, "none" for just
  // learning, or null to follow the goal's wording.
  // A saved goal's purpose counts as picked by hand only if its wording
  // wouldn't have chosen it; otherwise keep following the wording.
  const [purposeChoice, setPurposeChoice] = useState<PurposeId | 'none' | null>(() => {
    if (!savedGoal) return null
    const fromWording = suggestPurpose(savedGoal.statement, savedGoal.subjectId)
    if (fromWording === (savedGoal.purpose ?? null)) return null
    return savedGoal.purpose ?? 'none'
  })

  const suggestedId = suggestSubject(statement)
  const subject = subjectId ? findSubject(subjectId) : undefined
  const effectiveTarget = Math.max(startLevel, targetLevel) as Level
  const preview = subject
    ? planTopics({ statement, subjectId: subject.id, startLevel, targetLevel: effectiveTarget, categories })
    : null
  const focusTopics = preview ? preview.topics.filter((t) => preview.focusIds.has(t.id)) : []
  const purposes = subject ? purposesFor(subject.id) : []
  const wanted = purposeChoice === 'none' ? null : (purposeChoice ?? (subject ? suggestPurpose(statement, subject.id) : null))
  const purpose = purposes.find((p) => p.id === wanted)
  const extraSteps = subject && purpose
    ? purposeSteps({ statement, subjectId: subject.id, startLevel, targetLevel: effectiveTarget, purpose: purpose.id })
    : { before: [], after: [] }
  // What the goal asks beyond its subject, which gets a step of its own.
  const goalExtra = subject ? goalSpecifics(statement, subject) : null
  const tailoredCount = preview && purpose ? preview.topics.filter((t) => purpose.topicResources[t.id]).length : 0
  // The resources each step will really have, counted the way the roadmap
  // counts them: the topic's own, plus any for the purpose and from related
  // topics. Counting only the topic's own made the preview say 4 and the step 6.
  const resourcesByTitle = new Map(
    subject
      ? planRoadmap({
          statement,
          subjectId: subject.id,
          startLevel,
          targetLevel: effectiveTarget,
          categories,
          ...(purpose ? { purpose: purpose.id } : {}),
        }).steps.map((step) => [step.title, ownResources(step)])
      : [],
  )
  const trimmedStatement = statement.trim()
  // A subject picked by hand for a goal that names nothing in it gets the
  // subject's standard path; say so rather than let it look tailored.
  const standardPathOnly = subject && trimmedStatement !== '' && suggestedId !== subject.id && focusTopics.length === 0
  // Areas the student picked whose topics are all below where they're
  // starting: the roadmap leaves them out as already known, and says so.
  const skippedAreas = subject
    ? categories.filter((category) =>
        subject.topics.filter((t) => t.category === category).every((t) => t.level < startLevel),
      )
    : []

  // Categories belong to one subject, so switching subject clears them.
  const chooseSubject = (id: string) => {
    if (id !== subjectId) setCategories([])
    setSubjectId(id)
  }

  const handleStatementChange = (value: string) => {
    setStatement(value)
    // Follow the goal's wording until the student chooses a subject themselves,
    // including letting go of a subject when the wording no longer fits one.
    if (subjectPickedByHand) return
    const suggestion = suggestSubject(value)
    if (suggestion) chooseSubject(suggestion)
    else setSubjectId(null)
  }

  // For a goal the library has no path for: the goal at the end, and the
  // student builds the steps between.
  const handleCreateOwn = () => {
    clearGoal()
    saveRoadmap(createRoadmap(trimmedStatement))
    navigate('/roadmap')
  }

  const toggleCategory = (category: string) =>
    setCategories((current) =>
      current.includes(category) ? current.filter((c) => c !== category) : [...current, category],
    )

  const handleStartLevel = (level: Level) => {
    setStartLevel(level)
    if (targetLevel < level) setTargetLevel(level)
  }

  const handleCreate = () => {
    if (!subject) return
    const goal: GoalInput = {
      statement: statement.trim(),
      subjectId: subject.id,
      startLevel,
      targetLevel: effectiveTarget,
      ...(categories.length > 0 ? { categories } : {}),
      ...(purpose ? { purpose: purpose.id } : {}),
      ...(subjectPickedByHand ? { subjectChosen: true } : {}),
    }
    saveGoal(goal)
    saveRoadmap(planRoadmap(goal))
    navigate('/roadmap')
  }

  return (
    <div className="goals">
      <header className="goals-header">
        <p className="goals-eyebrow">Your goals</p>
        <h1>What do you want to achieve?</h1>
        <p className="goals-sub">
          Tell Dhruvast where you’re headed and it will lay out a path of topics, each with free
          resources, that you can reshape however you like.
        </p>
      </header>

      <section className="goals-section">
        <label className="goals-label" htmlFor="goal-statement">
          In your own words
        </label>
        <textarea
          id="goal-statement"
          rows={3}
          value={statement}
          placeholder="e.g. I want to feel confident with data structures before interviews next spring"
          onChange={(event) => handleStatementChange(event.target.value)}
        />
      </section>

      <section className="goals-section">
        <h2 className="goals-label">Subject</h2>
        <div className="goals-subjects">
          {SUBJECTS.map((option) => (
            <button
              key={option.id}
              type="button"
              aria-pressed={subjectId === option.id}
              className={`goals-subject${subjectId === option.id ? ' selected' : ''}`}
              onClick={() => {
                chooseSubject(option.id)
                setSubjectPickedByHand(true)
              }}
            >
              <span className="goals-subject-top">
                <strong>{option.title}</strong>
                {suggestedId === option.id && <span className="goals-badge">Matches your goal</span>}
              </span>
              <span className="goals-subject-description">{option.description}</span>
            </button>
          ))}
        </div>
        <p className="goals-hint">Not here? Describe your goal above, and you can start a roadmap of your own.</p>
      </section>

      <div className="goals-levels">
        <section className="goals-section">
          <h2 className="goals-label">Your experience with this subject</h2>
          <div className="goals-segmented">
            {LEVELS.map((level) => (
              <button
                key={level.value}
                type="button"
                aria-pressed={startLevel === level.value}
                className={startLevel === level.value ? 'selected' : ''}
                onClick={() => handleStartLevel(level.value)}
              >
                {level.now}
              </button>
            ))}
          </div>
        </section>

        <section className="goals-section">
          <h2 className="goals-label">How advanced do you want to go?</h2>
          <div className="goals-segmented">
            {LEVELS.map((level) => (
              <button
                key={level.value}
                type="button"
                aria-pressed={effectiveTarget === level.value}
                className={effectiveTarget === level.value ? 'selected' : ''}
                disabled={level.value < startLevel}
                title={level.value < startLevel ? 'You’re already past this level' : undefined}
                onClick={() => setTargetLevel(level.value)}
              >
                {level.target}
              </button>
            ))}
          </div>
        </section>
      </div>

      {subject && purposes.length > 0 && (
        <section className="goals-section">
          <h2 className="goals-label">What’s it for? (optional)</h2>
          <p className="goals-hint">
            {purposeChoice === null && purpose
              ? 'Picked from your goal’s wording. Change it if that’s not right.'
              : 'Resources that suit your purpose go first on each step, ahead of the general ones.'}
          </p>
          <div className="goals-categories" role="group" aria-label="What it’s for">
            <button
              type="button"
              aria-pressed={!purpose}
              className={!purpose ? 'selected' : ''}
              onClick={() => setPurposeChoice('none')}
            >
              Just to learn it
            </button>
            {purposes.map((option) => (
              <button
                key={option.id}
                type="button"
                aria-pressed={purpose?.id === option.id}
                className={purpose?.id === option.id ? 'selected' : ''}
                onClick={() => setPurposeChoice(option.id)}
              >
                {option.choice}
              </button>
            ))}
          </div>
        </section>
      )}

      {subject && (
        <section className="goals-section">
          <h2 className="goals-label">Narrow it down (optional)</h2>
          <p className="goals-hint">
            Pick the areas of {subject.title} you care about most, and the roadmap is built around them, plus
            what you need to learn first. Pick none to cover everything up to your level.
          </p>
          <div className="goals-categories" role="group" aria-label="Topic categories">
            {categoriesOf(subject).map((category) => (
              <button
                key={category}
                type="button"
                aria-pressed={categories.includes(category)}
                className={categories.includes(category) ? 'selected' : ''}
                onClick={() => toggleCategory(category)}
              >
                {category}
              </button>
            ))}
          </div>
        </section>
      )}

      <section className="goals-preview" aria-live="polite">
        {subject && preview ? (
          <>
            <h2>Your roadmap will cover</h2>
            {standardPathOnly ? (
              <div className="goals-standard-note">
                <p>
                  Your goal doesn’t mention anything in {subject.title}, so this is the subject’s standard path,
                  not one built around your goal.
                </p>
                <ConfirmButton
                  className="goals-link"
                  needsConfirm={loadRoadmap() !== null}
                  message="This replaces your current roadmap with one you build yourself. Study time you’ve logged stays in your Study log."
                  confirmLabel="Replace my roadmap"
                  onConfirm={handleCreateOwn}
                >
                  Start my own roadmap for this goal instead
                </ConfirmButton>
              </div>
            ) : focusTopics.length > 0 ? (
              <p className="goals-focus-note">
                Built around{' '}
                {categories.length > 0 ? 'what your goal names and the areas you picked' : 'what your goal names'}:{' '}
                <strong>{focusTopics.map((t) => t.title).join(', ')}</strong>, plus what you need to
                learn first. (The level you want to reach doesn’t limit topics you asked for.)
              </p>
            ) : (
              <p className="goals-hint">
                Your goal doesn’t name specific topics, so this covers everything up to the level
                you chose. Mention topics, like “graphs”, or pick areas above to build around them.
              </p>
            )}
            {skippedAreas.length > 0 && (
              <p className="goals-hint">
                {skippedAreas.map((area) => `“${area}”`).join(' and ')} {skippedAreas.length === 1 ? 'is' : 'are'} below
                where you’re starting, so {skippedAreas.length === 1 ? 'it’s' : 'they’re'} treated as known and left
                out. Choose an earlier starting point to include {skippedAreas.length === 1 ? 'it' : 'them'}.
              </p>
            )}
            {purpose && (
              <p className="goals-focus-note">
                Tailored {purpose.label.replace(/^For /, 'for ')}:{' '}
                {tailoredCount > 0 && (
                  <>
                    matching resources go first on {tailoredCount} step{tailoredCount === 1 ? '' : 's'}
                    {extraSteps.before.length + extraSteps.after.length > 0 ? ', and ' : '.'}
                  </>
                )}
                {extraSteps.before.length + extraSteps.after.length > 0 && (
                  <>
                    the roadmap adds{' '}
                    <strong>
                      {[...extraSteps.before, ...extraSteps.after].map((step) => step.title).join(' and ')}
                    </strong>
                    .
                  </>
                )}
              </p>
            )}
            {extraSteps.before.length > 0 && (
              <div className="goals-preview-level">
                <h3>First</h3>
                <ol>
                  {extraSteps.before.map((step) => (
                    <li key={step.title}>
                      {step.title}
                      <span className="goals-tag">{purpose!.choice}</span>
                    </li>
                  ))}
                </ol>
              </div>
            )}
            {LEVELS.map((level) => {
              const topics = preview.topics.filter((t) => t.level === level.value)
              if (topics.length === 0) return null
              return (
                <div key={level.value} className="goals-preview-level">
                  <h3>{level.target}</h3>
                  <ol>
                    {topics.map((topic) => (
                      <li key={topic.id}>
                        {topic.title}
                        {preview.focusIds.has(topic.id) ? (
                          <span className="goals-tag">Your focus</span>
                        ) : (
                          focusTopics.length > 0 && <span className="goals-tag muted">Needed first</span>
                        )}
                        <ResourceSummary resources={resourcesByTitle.get(topic.title) ?? topic.resources} />
                      </li>
                    ))}
                  </ol>
                  <p className="goals-preview-check">Then a checkpoint: comfortable with the {level.name}?</p>
                </div>
              )
            })}
            {extraSteps.after.length > 0 && (
              <div className="goals-preview-level">
                <h3>Before your goal</h3>
                <ol>
                  {extraSteps.after.map((step) => (
                    <li key={step.title}>
                      {step.title}
                      <span className="goals-tag">{purpose!.choice}</span>
                    </li>
                  ))}
                </ol>
              </div>
            )}
            {goalExtra && (
              <div className="goals-preview-level">
                <h3>Then, for your goal</h3>
                <ol>
                  <li>
                    For your goal: {goalExtra}
                    <span className="goals-tag">Your focus</span>
                    <ResourceSummary resources={resourcesByTitle.get(`For your goal: ${goalExtra}`) ?? []} />
                  </li>
                </ol>
              </div>
            )}
            <ConfirmButton
              className="goals-create"
              needsConfirm={loadRoadmap() !== null}
              message="This replaces your current roadmap with this new one. Study time you’ve logged stays in your Study log."
              confirmLabel="Replace my roadmap"
              onConfirm={handleCreate}
            >
              Create this roadmap
            </ConfirmButton>
          </>
        ) : trimmedStatement ? (
          <div className="goals-own">
            <h2>No ready-made path for this yet</h2>
            <p>
              Dhruvast’s library doesn’t cover “{trimmedStatement}” yet. You can start a roadmap with this goal
              and add the steps and resources yourself, or pick the closest subject above for a ready-made path.
            </p>
            <ConfirmButton
              className="goals-create"
              needsConfirm={loadRoadmap() !== null}
              message="This replaces your current roadmap with one you build yourself. Study time you’ve logged stays in your Study log."
              confirmLabel="Replace my roadmap"
              onConfirm={handleCreateOwn}
            >
              Start my own roadmap
            </ConfirmButton>
          </div>
        ) : (
          <p className="goals-hint">
            Describe your goal or pick a subject, and a preview of your roadmap will appear here.
          </p>
        )}
      </section>
    </div>
  )
}

function ResourceSummary({ resources }: { resources: Pick<Resource, 'kind'>[] }) {
  return (
    <span>
      {resources.length} free resource{resources.length === 1 ? '' : 's'}:{' '}
      {modesOf(resources)
        .map((mode) => LEARNING_MODES.find((m) => m.mode === mode)!.label.toLowerCase())
        .join(' · ')}
    </span>
  )
}

export default GoalsPage
