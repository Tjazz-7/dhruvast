import { createContext, useContext } from 'react'
import type { StudyFolder } from './folders'
import type { ActiveSession, StudySession } from './sessions'
import type { StudySource } from './subjects'

export type StartOptions = {
  subject: string
  plannedMinutes: number
  stepId?: string
  stepTitle?: string
  folderId?: string
}

// What the button that opened the start dialog already knows.
export type StartPreset = {
  source?: StudySource
  stepId?: string
  folderId?: string
}

export type StudyContextValue = {
  active: ActiveSession | null
  now: number
  sessions: StudySession[]
  lastFinished: StudySession | null
  // True right after a session was stopped too soon to be saved.
  lastDiscarded: boolean
  // Returns an error message when the session can't start.
  start: (options: StartOptions) => string | null
  stop: () => void
  addSession: (session: StudySession) => void
  removeSession: (id: string) => void
  folders: StudyFolder[]
  // Callers check the name with validateFolderName first.
  createFolder: (name: string) => StudyFolder
  renameFolder: (id: string, name: string) => void
  // Removes the folder and all the time logged inside it.
  deleteFolder: (id: string) => void
  moveSession: (sessionId: string, folderId: string) => void
  dismissFinished: () => void
  // The open "What are you studying?" dialog, or null when it's closed.
  startDialog: StartPreset | null
  openStartDialog: (preset?: StartPreset) => void
  closeStartDialog: () => void
}

export const StudyContext = createContext<StudyContextValue | null>(null)

export function useStudy(): StudyContextValue {
  const value = useContext(StudyContext)
  if (!value) throw new Error('useStudy must be used inside StudyProvider')
  return value
}
