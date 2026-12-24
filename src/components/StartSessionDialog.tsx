import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { loadRoadmap, nextUnstudiedStep, topicSteps } from '../roadmap/model'
import { useStudy, type StartPreset } from '../study/context'
import { minutesByStep } from '../study/progress'
import { SESSION_LENGTHS } from '../study/sessions'
import { roadmapSubject, type StudySource } from '../study/subjects'
import { useFolderChoice } from '../study/useFolderChoice'
import FolderPicker from './FolderPicker'
import Modal from './Modal'
import './StartSessionDialog.css'

const SOURCES: { source: StudySource; label: string }[] = [
  { source: 'roadmap', label: 'Roadmap step' },
  { source: 'own', label: 'Off the Map' },
]

// The one way to set up a study session: every "start" button opens this,
// with the answer filled in when the button already knows it.
function StartSessionDialog({ preset }: { preset: StartPreset }) {
  const { start, sessions, closeStartDialog } = useStudy()
  const folderChoice = useFolderChoice(preset.folderId)
  const [roadmap] = useState(loadRoadmap)
  const topics = roadmap ? topicSteps(roadmap) : []
  // A step opened from the roadmap can be a review detour, which isn't a topic.
  const presetStep = roadmap?.steps.find((s) => s.id === preset.stepId)
  const stepOptions = presetStep && !topics.includes(presetStep) ? [presetStep, ...topics] : topics

  const [source, setSource] = useState<StudySource>(preset.source ?? (topics.length > 0 ? 'roadmap' : 'own'))
  const [stepId, setStepId] = useState(
    () =>
      presetStep?.id ?? (roadmap && nextUnstudiedStep(roadmap, minutesByStep(sessions))?.id) ?? stepOptions[0]?.id ?? '',
  )
  const [length, setLength] = useState(SESSION_LENGTHS[0])
  const [error, setError] = useState('')

  const chooseSource = (next: StudySource) => {
    setSource(next)
    setError('')
  }

  const selectedStep = stepOptions.find((s) => s.id === stepId)
  const canStart = source === 'own' || selectedStep !== undefined

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    const folderProblem = source === 'own' ? folderChoice.problem() : null
    if (folderProblem) {
      setError(folderProblem)
      return
    }
    let problem: string | null
    if (source === 'roadmap' && selectedStep) {
      problem = start({
        subject: roadmapSubject() ?? 'My roadmap',
        plannedMinutes: length,
        stepId: selectedStep.id,
        stepTitle: selectedStep.title,
      })
    } else {
      const folder = folderChoice.commit()
      problem = start({ subject: folder.name, plannedMinutes: length, folderId: folder.id })
    }
    if (problem) setError(problem)
    else closeStartDialog()
  }

  return (
    <Modal labelledBy="start-dialog-title" className="start-dialog" onClose={closeStartDialog}>
      <h2 id="start-dialog-title">What are you studying?</h2>
      <form onSubmit={handleSubmit} noValidate>
        <div className="start-dialog-categories" role="radiogroup" aria-label="Kind of study">
          {SOURCES.map((option) => (
            <label key={option.source} className="start-dialog-category">
              <input
                type="radio"
                name="study-source"
                checked={source === option.source}
                onChange={() => chooseSource(option.source)}
              />
              {option.label}
            </label>
          ))}
        </div>

        {source === 'roadmap' &&
          (stepOptions.length > 0 ? (
            <label className="start-dialog-field">
              <span>Step</span>
              <select value={stepId} onChange={(event) => setStepId(event.target.value)}>
                {stepOptions.map((step) => (
                  <option key={step.id} value={step.id}>
                    {step.title || 'Untitled step'}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <p className="start-dialog-empty">
              No roadmap yet.{' '}
              <Link to="/goals" onClick={closeStartDialog}>
                Set a goal
              </Link>{' '}
              to get one.
            </p>
          ))}

        {source === 'own' && <FolderPicker choice={folderChoice} fieldClass="start-dialog-field" />}

        <label className="start-dialog-field">
          <span>Length</span>
          <select value={length} onChange={(event) => setLength(Number(event.target.value))}>
            {SESSION_LENGTHS.map((minutes) => (
              <option key={minutes} value={minutes}>
                {minutes} minutes
              </option>
            ))}
          </select>
        </label>

        {error && (
          <p className="start-dialog-error" role="alert">
            {error}
          </p>
        )}

        <div className="start-dialog-actions">
          <button type="submit" className="modal-button primary" disabled={!canStart}>
            Start
          </button>
          <button type="button" className="modal-button" onClick={closeStartDialog}>
            Cancel
          </button>
        </div>
        <p className="start-dialog-hint">
          The timer keeps running in the sidebar and your browser tab while you study elsewhere.
        </p>
      </form>
    </Modal>
  )
}

export default StartSessionDialog
