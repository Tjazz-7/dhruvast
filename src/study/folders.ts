import { POP_COLORS, type PopColor } from '../fun/art'
import { newId } from '../roadmap/model'
import { readJson, writeJson, type ActiveSession, type StudySession } from './sessions'

// "Off the Map" is everything studied outside the roadmap. Inside it, one
// folder per subject, and inside each folder, the time logged for that subject.
export type StudyFolder = { id: string; name: string; color: PopColor }

export const MAX_FOLDER_NAME = 40
const FOLDERS_KEY = 'pathfinder-folders'
const FALLBACK_FOLDER_NAME = 'Unsorted'

const nameKey = (name: string) => name.trim().toLowerCase()

export function findFolderByName(name: string, folders: StudyFolder[]): StudyFolder | undefined {
  return folders.find((folder) => nameKey(folder.name) === nameKey(name))
}

export function validateFolderName(raw: string, folders: StudyFolder[], renamingId?: string): string | null {
  const name = raw.trim()
  if (!name) return 'Give the folder a name.'
  if (name.length > MAX_FOLDER_NAME) return `Keep the folder name under ${MAX_FOLDER_NAME} characters.`
  const existing = findFolderByName(name, folders)
  if (existing && existing.id !== renamingId) return `You already have a folder called “${existing.name}”.`
  return null
}

// New folders take the next hue in turn, so neighbors look different.
export function makeFolder(name: string, folders: StudyFolder[]): StudyFolder {
  return { id: newId(), name: name.trim(), color: POP_COLORS[folders.length % POP_COLORS.length] }
}

export function sortedFolders(folders: StudyFolder[]): StudyFolder[] {
  return [...folders].sort((a, b) => a.name.localeCompare(b.name))
}

// Finds the folder for a subject, making one if there isn't one yet.
function folderForSubject(subject: string, folders: StudyFolder[]): { folder: StudyFolder; folders: StudyFolder[] } {
  // Shaped before the lookup, so a long subject finds the folder it made last time.
  const name = subject.trim().slice(0, MAX_FOLDER_NAME).trim() || FALLBACK_FOLDER_NAME
  const existing = findFolderByName(name, folders)
  if (existing) return { folder: existing, folders }
  const folder = makeFolder(name, folders)
  return { folder, folders: [...folders, folder] }
}

// Every session outside the roadmap belongs in a folder. Sessions from before
// folders existed, or whose folder is missing, are filed by their subject.
export function fileSessions(
  sessions: StudySession[],
  folders: StudyFolder[],
): { sessions: StudySession[]; folders: StudyFolder[] } {
  let current = folders
  const filed = sessions.map((session) => {
    if (session.stepId) return session
    const known = current.find((folder) => folder.id === session.folderId)
    if (known) return session.subject === known.name ? session : { ...session, subject: known.name }
    const result = folderForSubject(session.subject, current)
    current = result.folders
    return { ...session, folderId: result.folder.id, subject: result.folder.name }
  })
  return { sessions: filed, folders: current }
}

// The same for a session still running when the app opens.
export function fileActiveSession(
  active: ActiveSession,
  folders: StudyFolder[],
): { active: ActiveSession; folders: StudyFolder[] } {
  if (active.stepId || folders.some((folder) => folder.id === active.folderId)) return { active, folders }
  const result = folderForSubject(active.subject, folders)
  return { active: { ...active, folderId: result.folder.id, subject: result.folder.name }, folders: result.folders }
}

function isFolder(value: unknown): value is StudyFolder {
  const folder = value as StudyFolder
  return (
    typeof folder === 'object' &&
    folder !== null &&
    typeof folder.id === 'string' &&
    typeof folder.name === 'string' &&
    folder.name.trim() !== '' &&
    POP_COLORS.includes(folder.color)
  )
}

export function loadFolders(): StudyFolder[] {
  const data = readJson(FOLDERS_KEY)
  if (!Array.isArray(data)) return []
  const seen = new Set<string>()
  return data.filter(isFolder).filter((folder) => !seen.has(folder.id) && seen.add(folder.id))
}

export function saveFolders(folders: StudyFolder[]) {
  writeJson(FOLDERS_KEY, folders)
}
