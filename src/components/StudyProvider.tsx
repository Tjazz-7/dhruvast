import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { StudyContext, type StartOptions, type StartPreset } from '../study/context'
import {
  fileActiveSession,
  fileSessions,
  loadFolders,
  makeFolder,
  saveFolders,
  type StudyFolder,
} from '../study/folders'
import {
  MAX_LOGGED_MINUTES,
  finishSession,
  formatClock,
  loadActiveSession,
  loadSessions,
  remainingSeconds,
  saveActiveSession,
  saveSessions,
  validateSubject,
  type ActiveSession,
  type StudySession,
} from '../study/sessions'

// Owns the one running study session and the session history, so the timer
// in the sidebar, the roadmap, and the Study log all agree, and a session
// keeps running across page changes and reloads.
// A session whose time ran out while the app was closed is saved on load.
// Anything outside the roadmap that isn't in a folder yet gets filed here.
function loadInitialState(): { active: ActiveSession | null; sessions: StudySession[]; folders: StudyFolder[] } {
  const savedActive = loadActiveSession()
  const now = Date.now()
  const expired = savedActive !== null && remainingSeconds(savedActive, now) === 0
  const finished = expired ? finishSession(savedActive, now) : null
  const filed = fileSessions(finished ? [finished, ...loadSessions()] : loadSessions(), loadFolders())
  if (!savedActive || expired) return { active: null, ...filed }
  const { active, folders } = fileActiveSession(savedActive, filed.folders)
  return { active, sessions: filed.sessions, folders }
}

function StudyProvider({ children }: { children: ReactNode }) {
  const [initial] = useState(loadInitialState)
  const [active, setActive] = useState<ActiveSession | null>(initial.active)
  const [sessions, setSessions] = useState<StudySession[]>(initial.sessions)
  const [folders, setFolders] = useState<StudyFolder[]>(initial.folders)
  const [lastFinished, setLastFinished] = useState<StudySession | null>(null)
  const [lastDiscarded, setLastDiscarded] = useState(false)
  const [now, setNow] = useState(() => Date.now())
  const [startDialog, setStartDialog] = useState<StartPreset | null>(null)

  useEffect(() => saveSessions(sessions), [sessions])
  useEffect(() => saveActiveSession(active), [active])
  useEffect(() => saveFolders(folders), [folders])

  const finish = useCallback((session: ActiveSession, at: number) => {
    const finished = finishSession(session, at)
    if (finished) setSessions((current) => [finished, ...current])
    setLastFinished(finished)
    setLastDiscarded(finished === null)
    setActive(null)
  }, [])

  // Ticks once a second while studying, and finishes the session when time's up.
  useEffect(() => {
    if (!active) return
    const timer = setInterval(() => {
      const at = Date.now()
      if (remainingSeconds(active, at) === 0) finish(active, at)
      else setNow(at)
    }, 1000)
    return () => clearInterval(timer)
  }, [active, finish])

  const stop = useCallback(() => {
    if (active) finish(active, Date.now())
  }, [active, finish])

  // The countdown in the tab title stays visible while studying in another tab.
  useEffect(() => {
    document.title = active
      ? `${formatClock(remainingSeconds(active, now))} · ${active.subject} — Dhruvast`
      : 'Dhruvast'
  }, [active, now])

  const start = useCallback(
    (options: StartOptions) => {
      if (active) return 'A study session is already running. Stop it first.'
      const subjectError = validateSubject(options.subject)
      if (subjectError) return subjectError
      if (!(options.plannedMinutes > 0 && options.plannedMinutes <= MAX_LOGGED_MINUTES)) {
        return 'Pick a session length.'
      }
      const startedAt = Date.now()
      setActive({ ...options, subject: options.subject.trim(), startedAt })
      setNow(startedAt)
      setLastFinished(null)
      setLastDiscarded(false)
      return null
    },
    [active],
  )

  const addSession = useCallback((session: StudySession) => {
    setSessions((current) => [session, ...current])
  }, [])

  const removeSession = useCallback((id: string) => {
    setSessions((current) => current.filter((s) => s.id !== id))
  }, [])

  const createFolder = useCallback(
    (name: string) => {
      const folder = makeFolder(name, folders)
      setFolders((current) => [...current, folder])
      return folder
    },
    [folders],
  )

  const renameFolder = useCallback((id: string, name: string) => {
    const newName = name.trim()
    setFolders((current) => current.map((f) => (f.id === id ? { ...f, name: newName } : f)))
    setSessions((current) => current.map((s) => (s.folderId === id ? { ...s, subject: newName } : s)))
    setActive((current) => (current?.folderId === id ? { ...current, subject: newName } : current))
  }, [])

  const deleteFolder = useCallback((id: string) => {
    setFolders((current) => current.filter((f) => f.id !== id))
    setSessions((current) => current.filter((s) => s.folderId !== id))
  }, [])

  const moveSession = useCallback(
    (sessionId: string, folderId: string) => {
      const folder = folders.find((f) => f.id === folderId)
      if (!folder) return
      setSessions((current) =>
        current.map((s) => (s.id === sessionId ? { ...s, folderId, subject: folder.name } : s)),
      )
    },
    [folders],
  )

  const dismissFinished = useCallback(() => {
    setLastFinished(null)
    setLastDiscarded(false)
  }, [])

  const openStartDialog = useCallback((preset: StartPreset = {}) => setStartDialog(preset), [])
  const closeStartDialog = useCallback(() => setStartDialog(null), [])

  return (
    <StudyContext.Provider
      value={{
        active,
        now,
        sessions,
        lastFinished,
        lastDiscarded,
        start,
        stop,
        addSession,
        removeSession,
        folders,
        createFolder,
        renameFolder,
        deleteFolder,
        moveSession,
        dismissFinished,
        startDialog,
        openStartDialog,
        closeStartDialog,
      }}
    >
      {children}
    </StudyContext.Provider>
  )
}

export default StudyProvider
