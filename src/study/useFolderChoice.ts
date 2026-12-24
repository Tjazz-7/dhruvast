import { useState } from 'react'
import { useStudy } from './context'
import { sortedFolders, validateFolderName, type StudyFolder } from './folders'

export const NEW_FOLDER = 'new-folder'

export type FolderChoice = ReturnType<typeof useFolderChoice>

// Which folder a form will save into: an existing one, or a new one being
// named. The new folder is only created once the whole form is valid.
export function useFolderChoice(initialFolderId?: string) {
  const { folders, createFolder } = useStudy()
  const [folderId, setFolderId] = useState(initialFolderId ?? '')
  const [newName, setNewName] = useState('')
  const sorted = sortedFolders(folders)
  const selected = folderId === NEW_FOLDER ? undefined : (sorted.find((f) => f.id === folderId) ?? sorted[0])

  return {
    folders: sorted,
    selected,
    newName,
    setFolderId,
    setNewName,
    problem: () => (selected ? null : validateFolderName(newName, folders)),
    name: selected ? selected.name : newName.trim(),
    commit: (): StudyFolder => {
      if (selected) return selected
      const created = createFolder(newName)
      setFolderId(created.id)
      setNewName('')
      return created
    },
  }
}
