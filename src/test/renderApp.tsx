import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import App from '../App'
import StudyProvider from '../components/StudyProvider'

// Renders the whole app — sidebar, providers, and routing — at one address,
// the same way a student opening that page would see it.
export function renderApp(path = '/') {
  return render(
    <StudyProvider>
      <MemoryRouter initialEntries={[path]}>
        <App />
      </MemoryRouter>
    </StudyProvider>,
  )
}

// The roadmap opens in View, for studying; changing it takes a click on Edit,
// as it does for a student (added 2026-11-29).
export async function switchToEdit() {
  fireEvent.click(await screen.findByRole('button', { name: 'Edit' }))
}
