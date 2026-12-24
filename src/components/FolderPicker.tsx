import { MAX_FOLDER_NAME } from '../study/folders'
import { NEW_FOLDER, type FolderChoice } from '../study/useFolderChoice'

// Choose a folder, or name a new one, in the same place. With no folders yet,
// only the name box is shown. The surrounding form supplies the field styling.
function FolderPicker({ choice, fieldClass }: { choice: FolderChoice; fieldClass: string }) {
  return (
    <>
      {choice.folders.length > 0 && (
        <label className={fieldClass}>
          <span>Folder</span>
          <select
            value={choice.selected?.id ?? NEW_FOLDER}
            onChange={(event) => choice.setFolderId(event.target.value)}
          >
            {choice.folders.map((folder) => (
              <option key={folder.id} value={folder.id}>
                {folder.name}
              </option>
            ))}
            <option value={NEW_FOLDER}>+ New folder…</option>
          </select>
        </label>
      )}
      {!choice.selected && (
        <label className={fieldClass}>
          <span>New folder name</span>
          <input
            value={choice.newName}
            maxLength={MAX_FOLDER_NAME + 1}
            placeholder="e.g. Linear algebra"
            onChange={(event) => choice.setNewName(event.target.value)}
          />
        </label>
      )}
    </>
  )
}

export default FolderPicker
