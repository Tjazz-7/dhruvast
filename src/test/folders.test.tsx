// @vitest-environment jsdom
// The owner asked for time outside the roadmap to live in a hierarchy: one place
// for it ("Off the Map"), with a folder for each subject that he can create
// and choose when logging.
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { createExampleRoadmap, saveRoadmap, topicSteps } from '../roadmap/model'
import { fileActiveSession, fileSessions, loadFolders, saveFolders, type StudyFolder } from '../study/folders'
import { loadActiveSession, loadSessions, saveActiveSession, saveSessions, type StudySession } from '../study/sessions'
import { renderApp } from './renderApp'

const folder = (id: string, name: string): StudyFolder => ({ id, name, color: 'teal' })

const entry = (id: string, subject: string, minutes: number, folderId?: string): StudySession => ({
  id,
  subject,
  minutes,
  startedAt: new Date().toISOString(),
  ...(folderId ? { folderId } : {}),
})

const offTheMap = () => within(screen.getByRole('region', { name: 'Off the Map' }))
const logForm = () =>
  within(screen.getByRole('heading', { name: 'Log time you studied elsewhere' }).closest('form')!)
const folderButton = (name: string) => offTheMap().getByRole('button', { name: new RegExp(`^${name}`) })
const inside = (name: string) => within(screen.getByRole('group', { name: `Inside ${name}` }))

async function logInto(user: ReturnType<typeof userEvent.setup>, folderName: string, minutes: string, note = '') {
  await user.selectOptions(logForm().getByLabelText('Folder'), folderName)
  await user.type(logForm().getByLabelText('Minutes'), minutes)
  if (note) await user.type(logForm().getByLabelText(/What did you cover/), note)
  await user.click(logForm().getByRole('button', { name: 'Log time' }))
}

describe('Off the Map folders', () => {
  it('creates a folder while logging time, opens it, and shows the entry inside', async () => {
    const user = userEvent.setup()
    renderApp('/log')
    await user.type(logForm().getByLabelText('New folder name'), 'Linear algebra')
    await user.type(logForm().getByLabelText('Minutes'), '45')
    await user.type(logForm().getByLabelText(/What did you cover/), 'Eigenvectors')
    await user.click(logForm().getByRole('button', { name: 'Log time' }))

    expect(logForm().getByRole('status').textContent).toBe('Logged 45m in Linear algebra.')
    expect(loadFolders().map((f) => f.name)).toEqual(['Linear algebra'])
    expect(folderButton('Linear algebra').textContent).toMatch(/1 entry.*45m/)
    expect(inside('Linear algebra').getByText('Eigenvectors')).toBeTruthy()
  })

  it('files time into the folder you pick, and adds up each folder on its own', async () => {
    saveFolders([folder('f1', 'Chemistry'), folder('f2', 'Piano')])
    const user = userEvent.setup()
    renderApp('/log')
    await logInto(user, 'Piano', '30')
    await logInto(user, 'Chemistry', '50')
    await logInto(user, 'Piano', '45')

    expect(folderButton('Piano').textContent).toMatch(/2 entries.*1h 15m/)
    expect(folderButton('Chemistry').textContent).toMatch(/1 entry.*50m/)
    expect(screen.getByRole('group', { name: 'Off the Map hours' }).textContent).toMatch(/2h 05m/)
    expect(loadSessions().filter((s) => s.folderId === 'f2').map((s) => s.minutes)).toEqual([45, 30])
  })

  it('makes an empty folder from the New folder button', async () => {
    const user = userEvent.setup()
    renderApp('/log')
    await user.click(offTheMap().getByRole('button', { name: '+ New folder' }))
    await user.type(offTheMap().getByLabelText('Name for the new folder'), 'Piano theory')
    await user.click(offTheMap().getByRole('button', { name: 'Create' }))
    expect(inside('Piano theory').getByText(/Nothing here yet/)).toBeTruthy()
    expect(folderButton('Piano theory').textContent).toMatch(/0 entries.*0m/)
  })

  it('rejects blank, overlong, and duplicate folder names', async () => {
    saveFolders([folder('f1', 'Chemistry')])
    const user = userEvent.setup()
    renderApp('/log')
    await user.click(offTheMap().getByRole('button', { name: '+ New folder' }))
    const name = offTheMap().getByLabelText('Name for the new folder')
    const create = () => user.click(offTheMap().getByRole('button', { name: 'Create' }))

    await create()
    expect(offTheMap().getByRole('alert').textContent).toMatch(/Give the folder a name/)
    await user.type(name, 'x'.repeat(41))
    await create()
    expect(offTheMap().getByRole('alert').textContent).toMatch(/under 40 characters/)
    await user.clear(name)
    await user.type(name, ' chemistry ')
    await create()
    expect(offTheMap().getByRole('alert').textContent).toMatch(/already have a folder/)
    expect(loadFolders()).toHaveLength(1)
  })

  it('doesn’t leave an empty folder behind when the minutes are wrong', async () => {
    const user = userEvent.setup()
    renderApp('/log')
    await user.type(logForm().getByLabelText('New folder name'), 'Typo folder')
    await user.type(logForm().getByLabelText('Minutes'), 'abc')
    await user.click(logForm().getByRole('button', { name: 'Log time' }))
    expect(logForm().getByRole('alert').textContent).toMatch(/whole number/)
    expect(loadFolders()).toEqual([])
  })

  it('renames a folder and keeps its time', async () => {
    saveFolders([folder('f1', 'Chemistry')])
    saveSessions([entry('a', 'Chemistry', 30, 'f1')])
    const user = userEvent.setup()
    renderApp('/log')
    await user.click(folderButton('Chemistry'))
    await user.click(inside('Chemistry').getByRole('button', { name: 'Rename' }))
    const input = inside('Chemistry').getByLabelText('Folder name')
    await user.clear(input)
    await user.type(input, 'Data Structures')
    await user.click(inside('Chemistry').getByRole('button', { name: 'Save' }))

    expect(folderButton('Data Structures').textContent).toMatch(/30m/)
    expect(loadSessions()[0]).toMatchObject({ subject: 'Data Structures', folderId: 'f1' })
  })

  it('moves an entry between folders, changing both totals', async () => {
    saveFolders([folder('f1', 'Chemistry'), folder('f2', 'Piano')])
    saveSessions([entry('a', 'Chemistry', 30, 'f1')])
    const user = userEvent.setup()
    renderApp('/log')
    await user.click(folderButton('Chemistry'))
    await user.selectOptions(inside('Chemistry').getByLabelText('Move 30m to another folder'), 'Piano')

    expect(folderButton('Chemistry').textContent).toMatch(/0 entries.*0m/)
    expect(folderButton('Piano').textContent).toMatch(/1 entry.*30m/)
  })

  it('deletes a folder and its time only after saying how much will go', async () => {
    saveFolders([folder('f1', 'Chemistry'), folder('f2', 'Piano')])
    saveSessions([entry('a', 'Chemistry', 30, 'f1'), entry('b', 'Piano', 20, 'f2')])
    const user = userEvent.setup()
    renderApp('/log')
    await user.click(folderButton('Chemistry'))
    await user.click(inside('Chemistry').getByRole('button', { name: 'Delete folder' }))
    expect(screen.getByRole('group', { name: 'Confirm' }).textContent).toMatch(/the 30m logged inside it/)
    expect(loadFolders()).toHaveLength(2)

    await user.click(within(screen.getByRole('group', { name: 'Confirm' })).getByRole('button', { name: 'Delete folder' }))
    expect(loadFolders().map((f) => f.name)).toEqual(['Piano'])
    expect(loadSessions().map((s) => s.id)).toEqual(['b'])
    expect(screen.getByRole('group', { name: 'Off the Map hours' }).textContent).toMatch(/20m/)
  })

  it('won’t delete the folder a running timer is saving into', async () => {
    saveFolders([folder('f1', 'Chemistry')])
    saveActiveSession({ subject: 'Chemistry', folderId: 'f1', plannedMinutes: 25, startedAt: Date.now() - 5 * 60_000 })
    const user = userEvent.setup()
    renderApp('/log')
    await user.click(folderButton('Chemistry'))
    expect(inside('Chemistry').queryByRole('button', { name: 'Delete folder' })).toBeNull()
  })

  it('keeps folders and their contents after reopening the app', async () => {
    const user = userEvent.setup()
    const first = renderApp('/log')
    await user.type(logForm().getByLabelText('New folder name'), 'Piano')
    await user.type(logForm().getByLabelText('Minutes'), '20')
    await user.click(logForm().getByRole('button', { name: 'Log time' }))
    first.unmount()
    renderApp('/log')
    expect(folderButton('Piano').textContent).toMatch(/20m/)
  })

  it('never mixes roadmap time into folders', () => {
    const roadmap = createExampleRoadmap()
    saveRoadmap(roadmap)
    const [step] = topicSteps(roadmap)
    saveSessions([{ ...entry('a', 'Piano', 30), stepId: step.id, stepTitle: step.title }])
    renderApp('/log')
    expect(loadFolders()).toEqual([])
    expect(screen.getByRole('group', { name: 'Off the Map hours' }).textContent).toMatch(/^Off the Map0m/)
  })
})

// The owner asked for the folders to sit together in one tile below the Roadmap
// tile, built like it, with folders that collapse.
describe('the folders tile', () => {
  const twoFolders = () => {
    saveFolders([folder('f1', 'Chemistry'), folder('f2', 'Piano')])
    saveSessions([{ ...entry('a', 'Chemistry', 30, 'f1'), note: 'Lab report' }, { ...entry('b', 'Piano', 45, 'f2'), note: 'Scales' }])
  }

  it('sits directly below the Roadmap tile, with the logging form outside it', () => {
    twoFolders()
    renderApp('/log')
    const roadmap = screen.getByRole('region', { name: 'Roadmap' })
    const tile = screen.getByRole('region', { name: 'Off the Map' })
    expect(roadmap.nextElementSibling).toBe(tile)
    expect(within(tile).queryByRole('heading', { name: 'Log time you studied elsewhere' })).toBeNull()
    expect(within(tile).getAllByRole('button', { expanded: false }).map((b) => b.textContent)).toEqual([
      expect.stringMatching(/^Chemistry/),
      expect.stringMatching(/^Piano/),
    ])
  })

  it('sums up its folders the way the Roadmap tile sums up steps', () => {
    twoFolders()
    renderApp('/log')
    expect(offTheMap().getByText('2 folders · 1h 15m total')).toBeTruthy()
  })

  it('opens and closes each folder on its own', async () => {
    twoFolders()
    const user = userEvent.setup()
    renderApp('/log')
    expect(screen.queryByText('Lab report')).toBeNull()

    await user.click(folderButton('Chemistry'))
    await user.click(folderButton('Piano'))
    expect(screen.getByText('Lab report')).toBeTruthy()
    expect(screen.getByText('Scales')).toBeTruthy()

    await user.click(folderButton('Chemistry'))
    expect(screen.queryByText('Lab report')).toBeNull()
    expect(screen.getByText('Scales')).toBeTruthy()
  })

  it('collapses the whole list, keeps the total in view, and reopens when you log', async () => {
    twoFolders()
    const user = userEvent.setup()
    renderApp('/log')
    await user.click(offTheMap().getByRole('button', { name: /Hide folders/ }))
    expect(offTheMap().queryByRole('button', { name: /^Piano/ })).toBeNull()
    expect(offTheMap().getByText('2 folders · 1h 15m total')).toBeTruthy()

    await logInto(user, 'Piano', '15')
    expect(folderButton('Piano').getAttribute('aria-expanded')).toBe('true')
    expect(offTheMap().getByText('2 folders · 1h 30m total')).toBeTruthy()
  })

  it('adds up the same from start to finish: new folder, hand-logged time, then a timed session', async () => {
    const user = userEvent.setup()
    const first = renderApp('/log')
    await user.click(offTheMap().getByRole('button', { name: '+ New folder' }))
    await user.type(offTheMap().getByLabelText('Name for the new folder'), 'Physics')
    await user.click(offTheMap().getByRole('button', { name: 'Create' }))
    await logInto(user, 'Physics', '40', 'Waves')
    await logInto(user, 'Physics', '20')
    expect(folderButton('Physics').textContent).toMatch(/2 entries.*1h/)
    first.unmount()

    const physics = loadFolders()[0]
    saveActiveSession({ subject: 'Physics', folderId: physics.id, plannedMinutes: 45, startedAt: Date.now() - 30 * 60_000 })
    renderApp('/log')
    await user.click(within(screen.getByRole('timer')).getByRole('button', { name: 'Stop and save' }))
    await user.click(screen.getByRole('button', { name: 'Done' }))

    expect(folderButton('Physics').textContent).toMatch(/3 entries.*1h 30m/)
    expect(screen.getByRole('group', { name: 'Off the Map hours' }).textContent).toMatch(/^Off the Map1h 30m/)
    expect(screen.getByRole('group', { name: 'All study hours' }).textContent).toMatch(/^All study1h 30m/)
    expect(screen.getByRole('group', { name: 'Roadmap hours' }).textContent).toMatch(/^Roadmap0m/)
    expect(loadSessions().every((s) => s.folderId === physics.id)).toBe(true)
  })
})

describe('the timer and folders', () => {
  it('saves a timed session into the folder chosen when starting it', async () => {
    saveFolders([folder('f1', 'Chemistry'), folder('f2', 'Piano')])
    const user = userEvent.setup()
    renderApp('/log')
    await user.click(screen.getByRole('button', { name: /No session running/ }))
    const dialog = within(screen.getByRole('dialog'))
    await user.selectOptions(dialog.getByLabelText('Folder'), 'Piano')
    await user.click(dialog.getByRole('button', { name: 'Start' }))
    expect(loadActiveSession()).toMatchObject({ subject: 'Piano', folderId: 'f2' })
  })

  it('opens the start screen on a folder from its Start a timer button', async () => {
    saveFolders([folder('f1', 'Chemistry'), folder('f2', 'Piano')])
    const user = userEvent.setup()
    renderApp('/log')
    await user.click(folderButton('Piano'))
    await user.click(inside('Piano').getByRole('button', { name: 'Start a timer' }))
    const dialog = within(screen.getByRole('dialog'))
    expect((dialog.getByRole('radio', { name: 'Off the Map' }) as HTMLInputElement).checked).toBe(true)
    expect((dialog.getByLabelText('Folder') as HTMLSelectElement).value).toBe('f2')
  })
})

describe('sorting older time into folders', () => {
  it('makes one folder per subject, merging different spellings', () => {
    const { sessions, folders } = fileSessions([entry('a', 'Chemistry', 30), entry('b', ' chemistry', 20), entry('c', 'Piano', 10)], [])
    expect(folders.map((f) => f.name)).toEqual(['Chemistry', 'Piano'])
    expect(sessions[1]).toMatchObject({ folderId: folders[0].id, subject: 'Chemistry' })
  })

  // Regression: the lookup used the full subject but the folder got a shortened
  // name, so every long subject made a duplicate folder.
  it('keeps one folder for a subject too long for a folder name', () => {
    const long = 'A very long subject name that goes well past the folder limit'
    const { sessions, folders } = fileSessions([entry('a', long, 30), entry('b', long, 20)], [])
    expect(folders).toHaveLength(1)
    expect(folders[0].name.length).toBeLessThanOrEqual(40)
    expect(sessions[1]).toMatchObject({ folderId: folders[0].id, subject: folders[0].name })
    expect(fileSessions([entry('c', long, 5)], folders).folders).toHaveLength(1)
  })

  // Regression: a blank subject made a nameless folder, which isn't valid on
  // reload, so its time kept being refiled.
  it('files a session with a blank subject under a named folder', () => {
    const { sessions, folders } = fileSessions([entry('a', '   ', 30)], [])
    expect(folders.map((f) => f.name)).toEqual(['Unsorted'])
    expect(sessions[0]).toMatchObject({ folderId: folders[0].id, subject: 'Unsorted' })
  })

  it('refiles a session whose folder has gone missing, and leaves roadmap time alone', () => {
    const roadmapEntry = { ...entry('r', 'Algorithms', 15), stepId: 'step' }
    const { sessions, folders } = fileSessions([entry('a', 'Piano', 30, 'gone'), roadmapEntry], [])
    expect(folders.map((f) => f.name)).toEqual(['Piano'])
    expect(sessions[0].folderId).toBe(folders[0].id)
    expect(sessions[1]).toEqual(roadmapEntry)
  })

  it('files a session that was already running', () => {
    const { active, folders } = fileActiveSession({ subject: 'Piano', startedAt: 1, plannedMinutes: 25 }, [])
    expect(active.folderId).toBe(folders[0].id)
  })

  it('moves your existing sessions in when the app opens', () => {
    saveSessions([entry('a', 'Chemistry', 30), entry('b', 'Chemistry', 15)])
    renderApp('/log')
    expect(folderButton('Chemistry').textContent).toMatch(/2 entries.*45m/)
    expect(loadSessions().every((s) => s.folderId)).toBe(true)
  })

  it('ignores damaged saved folders', () => {
    localStorage.setItem(
      'pathfinder-folders',
      JSON.stringify([{ id: 'a', name: 'OK', color: 'teal' }, { id: 'a', name: 'Copy', color: 'teal' }, { id: 'b', name: '  ', color: 'teal' }, { id: 'c', name: 'Bad', color: 'plaid' }, 7]),
    )
    expect(loadFolders().map((f) => f.name)).toEqual(['OK'])
  })
})

describe('the study sky explains itself', () => {
  it('says what it is, and what to do, before any study', () => {
    renderApp('/log')
    expect(screen.getByText('Study sky')).toBeTruthy()
    expect(screen.getByText(/No stars yet\. Finish a session/)).toBeTruthy()
  })

  it('counts stars, and names the latest session', () => {
    saveSessions([entry('a', 'Chemistry', 2)])
    renderApp('/log')
    expect(screen.getByText(/1 star so far/)).toBeTruthy()
    expect(screen.getByText(/Latest: Chemistry · 2m/)).toBeTruthy()
  })
})
