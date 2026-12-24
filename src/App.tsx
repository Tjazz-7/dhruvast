import { lazy, Suspense, useState } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import AppShell from './components/AppShell'
import IntroScreen from './components/IntroScreen'
import { introAlreadySeen, markIntroSeen } from './intro'
import FeedPage from './pages/FeedPage'
import GoalsPage from './pages/GoalsPage'
import HomePage from './pages/HomePage'
import StudyLogPage from './pages/StudyLogPage'

// The roadmap pulls in the flowchart library, by far the biggest dependency,
// so it's only downloaded when the Roadmap page is opened.
const RoadmapPage = lazy(() => import('./pages/RoadmapPage'))
// The notices carry every library's full license text, so they load on demand too.
const NoticesPage = lazy(() => import('./pages/NoticesPage'))

function App() {
  const [showIntro, setShowIntro] = useState(() => !introAlreadySeen())

  return (
    <>
      {showIntro && (
        <IntroScreen
          onStart={() => {
            markIntroSeen()
            setShowIntro(false)
          }}
        />
      )}
      <AppRoutes />
    </>
  )
}

function AppRoutes() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<HomePage />} />
        <Route path="goals" element={<GoalsPage />} />
        <Route
          path="roadmap"
          element={
            <Suspense fallback={<p className="page-loading">Loading your roadmap…</p>}>
              <RoadmapPage />
            </Suspense>
          }
        />
        <Route path="log" element={<StudyLogPage />} />
        <Route path="feed" element={<FeedPage />} />
        <Route
          path="notices"
          element={
            <Suspense fallback={<p className="page-loading">Loading the notices…</p>}>
              <NoticesPage />
            </Suspense>
          }
        />
        {/* Progress and Syllabus became the Study log; old links still land there. */}
        <Route path="progress" element={<Navigate to="/log" replace />} />
        <Route path="syllabus" element={<Navigate to="/log" replace />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}

export default App
