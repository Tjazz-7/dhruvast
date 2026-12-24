import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import './game.css'
import App from './App.tsx'
import StudyProvider from './components/StudyProvider'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <StudyProvider>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </StudyProvider>
  </StrictMode>,
)
