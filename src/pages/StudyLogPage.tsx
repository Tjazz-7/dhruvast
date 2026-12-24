import { useState, type FormEvent, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import Companion from '../components/Companion'
import ConfirmButton from '../components/ConfirmButton'
import FolderPicker from '../components/FolderPicker'
import StudySky from '../components/StudySky'
import { pipLogLine } from '../fun/pip'
import { loadRoadmap, topicSteps } from '../roadmap/model'
import { useStudy } from '../study/context'
import { formatDateKey, toDateKey } from '../study/dates'
import { MAX_FOLDER_NAME, sortedFolders, validateFolderName, type StudyFolder } from '../study/folders'
import { formatMinutes, minutesByStep, sessionsInLastDays, studyStreak, totalMinutes } from '../study/progress'
import { MAX_SUBJECT_LENGTH, validateManualLog, type StudySession } from '../study/sessions'
import { splitBySource } from '../study/subjects'
import { useFolderChoice } from '../study/useFolderChoice'
import './StudyLogPage.css'

const ENTRIES_SHOWN = 6

const entryDate = (session: StudySession) => formatDateKey(toDateKey(new Date(session.startedAt)))
const howRecorded = (session: StudySession) => (session.manual ? 'logged by hand' : 'timed')

// Only how much was studied, kept in two groups that never mix: the roadmap,
// and "Off the Map", where everything else is sorted into folders.
function StudyLogPage() {
  const { sessions, active, openStartDialog } = useStudy()
  const [now] = useState(() => new Date())
  const allTime = splitBySource(sessions)
  const lastWeek = splitBySource(sessionsInLastDays(sessions, 7, now))
  const [foldersShown, setFoldersShown] = useState(true)
  const [openFolderIds, setOpenFolderIds] = useState<string[]>([])

  const toggleFolder = (id: string) =>
    setOpenFolderIds((open) => (open.includes(id) ? open.filter((other) => other !== id) : [...open, id]))

  // After logging or creating, the folder opens so the result is in view.
  const revealFolder = (id: string) => {
    setFoldersShown(true)
    setOpenFolderIds((open) => (open.includes(id) ? open : [...open, id]))
  }

  return (
    <div className="study-log">
      <header className="study-log-header">
        <h1>Study log</h1>
        <Companion line={pipLogLine({ sessionCount: sessions.length, streak: studyStreak(sessions, now) })} size={72} />
      </header>

      <section className="study-log-totals" aria-label="Your hours">
        <Totals label="All study" tone="" recent={[...lastWeek.roadmap, ...lastWeek.own]} all={sessions} />
        <Totals label="Roadmap" tone="pop-teal" recent={lastWeek.roadmap} all={allTime.roadmap} />
        <Totals label="Off the Map" tone="pop-violet" recent={lastWeek.own} all={allTime.own} />
      </section>

      <StudySky sessions={sessions} />

      {sessions.length === 0 && !active && (
        <button type="button" className="study-log-button primary" onClick={() => openStartDialog()}>
          Start studying
        </button>
      )}

      <div className="study-log-columns">
        <div className="study-log-stack">
          <RoadmapHours sessions={allTime.roadmap} />
          <OffTheMap
            sessions={allTime.own}
            shown={foldersShown}
            openIds={openFolderIds}
            onToggleShown={() => setFoldersShown(!foldersShown)}
            onToggleFolder={toggleFolder}
            onReveal={revealFolder}
          />
        </div>
        <ManualLog onLogged={revealFolder} />
      </div>
    </div>
  )
}

function Totals({
  label,
  tone,
  recent,
  all,
}: {
  label: string
  tone: string
  recent: StudySession[]
  all: StudySession[]
}) {
  return (
    <div className={`study-log-total ${tone}`} role="group" aria-label={`${label} hours`}>
      <span className="study-log-total-label">{label}</span>
      <span className="study-log-total-value">{formatMinutes(totalMinutes(recent))}</span>
      <span className="study-log-muted">
        last 7 days · {formatMinutes(totalMinutes(all))} all time
      </span>
    </div>
  )
}

function RoadmapHours({ sessions }: { sessions: StudySession[] }) {
  const roadmap = loadRoadmap()
  const steps = roadmap ? topicSteps(roadmap) : []
  const studied = minutesByStep(sessions)
  const studiedCount = steps.filter((step) => studied.has(step.id)).length

  return (
    <section className="study-log-card pop-teal" aria-labelledby="study-log-roadmap">
      <h2 id="study-log-roadmap">Roadmap</h2>
      {roadmap ? (
        <div className="study-log-steps">
          <span className="study-log-muted">
            {studiedCount} of {steps.length} steps studied
          </span>
          <span className="study-log-bar" aria-hidden="true">
            <span style={{ width: `${steps.length ? (studiedCount / steps.length) * 100 : 0}%` }} />
          </span>
        </div>
      ) : (
        <p className="study-log-muted">
          No roadmap yet. <Link to="/goals">Set a goal</Link> to get one.
        </p>
      )}
      {sessions.length === 0 ? (
        <p className="study-log-muted">Time you study from your roadmap will appear here.</p>
      ) : (
        <EntryList
          sessions={sessions}
          describe={(session) => ({
            name: session.stepTitle || session.subject,
            detail: `${entryDate(session)} · ${howRecorded(session)}`,
          })}
        />
      )}
    </section>
  )
}

function EntryList({
  sessions,
  describe,
  extra,
}: {
  sessions: StudySession[]
  describe: (session: StudySession) => { name: string; detail: string }
  extra?: (session: StudySession) => ReactNode
}) {
  const { removeSession } = useStudy()
  const [showAll, setShowAll] = useState(false)
  const shown = showAll ? sessions : sessions.slice(0, ENTRIES_SHOWN)

  return (
    <>
      <ul className="study-log-entries">
        {shown.map((session) => {
          const { name, detail } = describe(session)
          return (
            <li key={session.id}>
              <span>
                <strong>{name}</strong>
                <span className="study-log-muted block">{detail}</span>
                {extra?.(session)}
              </span>
              <span className="study-log-entry-end">
                {formatMinutes(session.minutes)}
                <ConfirmButton
                  className="study-log-remove"
                  ariaLabel={`Delete ${formatMinutes(session.minutes)} of ${session.stepTitle || session.subject}`}
                  message="Delete this entry from your log?"
                  confirmLabel="Delete"
                  onConfirm={() => removeSession(session.id)}
                >
                  ×
                </ConfirmButton>
              </span>
            </li>
          )
        })}
      </ul>
      {sessions.length > ENTRIES_SHOWN && (
        <button type="button" className="study-log-more" onClick={() => setShowAll(!showAll)}>
          {showAll ? 'Show fewer' : `Show all ${sessions.length}`}
        </button>
      )}
    </>
  )
}

// The tile of folders, built like the Roadmap tile above it: a title, a line
// of progress with a bar, then the contents.
function OffTheMap({
  sessions,
  shown,
  openIds,
  onToggleShown,
  onToggleFolder,
  onReveal,
}: {
  sessions: StudySession[]
  shown: boolean
  openIds: string[]
  onToggleShown: () => void
  onToggleFolder: (id: string) => void
  onReveal: (id: string) => void
}) {
  const { folders } = useStudy()
  const sorted = sortedFolders(folders).map((folder) => ({
    folder,
    sessions: sessions.filter((s) => s.folderId === folder.id),
  }))

  return (
    <section className="study-log-card pop-violet" aria-labelledby="study-log-own">
      <div className="study-log-card-head">
        <h2 id="study-log-own">Off the Map</h2>
        {sorted.length > 0 && (
          <button type="button" className="folder-collapse" aria-expanded={shown} onClick={onToggleShown}>
            {shown ? 'Hide folders' : 'Show folders'}
            <span className={`folder-chevron${shown ? ' open' : ''}`} aria-hidden="true">
              ›
            </span>
          </button>
        )}
      </div>
      {sorted.length === 0 ? (
        <p className="study-log-muted">Everything you study outside your roadmap, one folder per subject.</p>
      ) : (
        <div className="study-log-steps">
          <span className="study-log-muted">
            {sorted.length} {sorted.length === 1 ? 'folder' : 'folders'} · {formatMinutes(totalMinutes(sessions))} total
          </span>
          {sessions.length > 0 && (
            <span className="folder-share" aria-hidden="true">
              {sorted
                .filter((entry) => entry.sessions.length > 0)
                .map((entry) => (
                  <span
                    key={entry.folder.id}
                    className={`pop-${entry.folder.color}`}
                    style={{ flexGrow: totalMinutes(entry.sessions) }}
                  />
                ))}
            </span>
          )}
        </div>
      )}
      {sorted.length === 0 && (
        <p className="study-log-muted">Your folders will appear here once you log some time or create one.</p>
      )}
      {shown && sorted.length > 0 && (
        <ul className="folder-list">
          {sorted.map((entry) => (
            <FolderRow
              key={entry.folder.id}
              folder={entry.folder}
              sessions={entry.sessions}
              open={openIds.includes(entry.folder.id)}
              onToggle={() => onToggleFolder(entry.folder.id)}
            />
          ))}
        </ul>
      )}
      <NewFolder onCreated={onReveal} />
    </section>
  )
}

function FolderIcon() {
  return (
    <svg className="folder-icon" viewBox="0 0 24 20" aria-hidden="true">
      <path d="M2 4a2 2 0 0 1 2-2h5l2.5 3H20a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2z" />
    </svg>
  )
}

function FolderRow({
  folder,
  sessions,
  open,
  onToggle,
}: {
  folder: StudyFolder
  sessions: StudySession[]
  open: boolean
  onToggle: () => void
}) {
  const { active, folders, moveSession, deleteFolder, openStartDialog } = useStudy()
  const [renaming, setRenaming] = useState(false)
  const total = formatMinutes(totalMinutes(sessions))
  const timingHere = active?.folderId === folder.id
  const otherFolders = sortedFolders(folders).filter((f) => f.id !== folder.id)
  const entryWord = sessions.length === 1 ? 'entry' : 'entries'

  return (
    <li className={`folder pop-${folder.color}`}>
      <button type="button" className="folder-head" aria-expanded={open} onClick={onToggle}>
        <FolderIcon />
        <span className="folder-name">{folder.name}</span>
        <span className="study-log-muted">
          {sessions.length} {entryWord}
        </span>
        <span className="folder-total">{total}</span>
        <span className={`folder-chevron${open ? ' open' : ''}`} aria-hidden="true">
          ›
        </span>
      </button>

      {open && (
        <div className="folder-body" role="group" aria-label={`Inside ${folder.name}`}>
          {sessions.length === 0 ? (
            <p className="study-log-muted">Nothing here yet. Log some time above, or start a timer.</p>
          ) : (
            <EntryList
              sessions={sessions}
              describe={(session) => ({
                name: session.note || entryDate(session),
                detail: session.note ? `${entryDate(session)} · ${howRecorded(session)}` : howRecorded(session),
              })}
              extra={(session) =>
                otherFolders.length > 0 && (
                  <select
                    className="folder-move"
                    aria-label={`Move ${formatMinutes(session.minutes)} to another folder`}
                    value=""
                    onChange={(event) => moveSession(session.id, event.target.value)}
                  >
                    <option value="">Move to…</option>
                    {otherFolders.map((other) => (
                      <option key={other.id} value={other.id}>
                        {other.name}
                      </option>
                    ))}
                  </select>
                )
              }
            />
          )}

          {renaming ? (
            <RenameFolder folder={folder} onDone={() => setRenaming(false)} />
          ) : (
            <div className="folder-actions">
              <button
                type="button"
                className="folder-action"
                disabled={active !== null}
                onClick={() => openStartDialog({ source: 'own', folderId: folder.id })}
              >
                Start a timer
              </button>
              <button type="button" className="folder-action" onClick={() => setRenaming(true)}>
                Rename
              </button>
              {!timingHere && (
                <ConfirmButton
                  className="folder-action"
                  message={
                    sessions.length > 0
                      ? `Delete “${folder.name}” and the ${total} logged inside it? This can’t be undone.`
                      : `Delete the empty folder “${folder.name}”?`
                  }
                  confirmLabel="Delete folder"
                  onConfirm={() => deleteFolder(folder.id)}
                >
                  Delete folder
                </ConfirmButton>
              )}
            </div>
          )}
        </div>
      )}
    </li>
  )
}

function RenameFolder({ folder, onDone }: { folder: StudyFolder; onDone: () => void }) {
  const { folders, renameFolder } = useStudy()
  const [name, setName] = useState(folder.name)
  const [error, setError] = useState('')

  const save = (event: FormEvent) => {
    event.preventDefault()
    const problem = validateFolderName(name, folders, folder.id)
    if (problem) {
      setError(problem)
      return
    }
    renameFolder(folder.id, name)
    onDone()
  }

  return (
    <form className="folder-inline" onSubmit={save} noValidate>
      <input aria-label="Folder name" value={name} autoFocus onChange={(event) => setName(event.target.value)} />
      <button type="submit" className="study-log-button">
        Save
      </button>
      <button type="button" className="folder-action" onClick={onDone}>
        Cancel
      </button>
      {error && (
        <p className="study-log-error" role="alert">
          {error}
        </p>
      )}
    </form>
  )
}

function NewFolder({ onCreated }: { onCreated: (id: string) => void }) {
  const { folders, createFolder } = useStudy()
  const [adding, setAdding] = useState(false)
  const [name, setName] = useState('')
  const [error, setError] = useState('')

  const close = () => {
    setAdding(false)
    setName('')
    setError('')
  }

  const create = (event: FormEvent) => {
    event.preventDefault()
    const problem = validateFolderName(name, folders)
    if (problem) {
      setError(problem)
      return
    }
    onCreated(createFolder(name).id)
    close()
  }

  if (!adding) {
    return (
      <button type="button" className="study-log-more" onClick={() => setAdding(true)}>
        + New folder
      </button>
    )
  }
  return (
    <form className="folder-inline" onSubmit={create} noValidate>
      <input
        aria-label="Name for the new folder"
        value={name}
        maxLength={MAX_FOLDER_NAME + 1}
        placeholder="e.g. Piano theory"
        autoFocus
        onChange={(event) => setName(event.target.value)}
      />
      <button type="submit" className="study-log-button">
        Create
      </button>
      <button type="button" className="folder-action" onClick={close}>
        Cancel
      </button>
      {error && (
        <p className="study-log-error" role="alert">
          {error}
        </p>
      )}
    </form>
  )
}

function ManualLog({ onLogged }: { onLogged: (folderId: string) => void }) {
  const { addSession } = useStudy()
  const choice = useFolderChoice()
  const [minutes, setMinutes] = useState('')
  const [note, setNote] = useState('')
  const [today] = useState(() => toDateKey(new Date()))
  const [date, setDate] = useState(today)
  const [message, setMessage] = useState<{ text: string; isError: boolean } | null>(null)

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    const folderProblem = choice.problem()
    if (folderProblem) {
      setMessage({ text: folderProblem, isError: true })
      return
    }
    const result = validateManualLog({ subject: choice.name, minutes, date, note }, new Date())
    if ('error' in result) {
      setMessage({ text: result.error, isError: true })
      return
    }
    // Only now, so a typo in the minutes doesn't leave an empty folder behind.
    const folder = choice.commit()
    addSession({ ...result.session, folderId: folder.id })
    onLogged(folder.id)
    setMessage({ text: `Logged ${formatMinutes(result.session.minutes)} in ${folder.name}.`, isError: false })
    setMinutes('')
    setNote('')
  }

  return (
    <form className="study-log-card study-log-form pop-amber" onSubmit={handleSubmit} noValidate>
      <h2>Log time you studied elsewhere</h2>
      <FolderPicker choice={choice} fieldClass="study-log-field" />
      <div className="study-log-row">
        <label className="study-log-field">
          <span>Minutes</span>
          <input inputMode="numeric" value={minutes} placeholder="45" onChange={(event) => setMinutes(event.target.value)} />
        </label>
        <label className="study-log-field">
          <span>Date</span>
          <input type="date" value={date} max={today} onChange={(event) => setDate(event.target.value)} />
        </label>
      </div>
      <label className="study-log-field">
        <span>What did you cover? (optional)</span>
        <input
          value={note}
          maxLength={MAX_SUBJECT_LENGTH + 1}
          placeholder="e.g. Chapter 3 problems"
          onChange={(event) => setNote(event.target.value)}
        />
      </label>
      <button type="submit" className="study-log-button primary">
        Log time
      </button>
      {message && (
        <p className={message.isError ? 'study-log-error' : 'study-log-success'} role={message.isError ? 'alert' : 'status'}>
          {message.text}
        </p>
      )}
    </form>
  )
}

export default StudyLogPage
