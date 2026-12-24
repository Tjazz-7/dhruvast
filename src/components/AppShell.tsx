import { useEffect, useRef } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { SECTION_LIST } from '../sections'
import { useStudy } from '../study/context'
import Celebration from './Celebration'
import Logo from './Logo'
import ProfileCorner from './ProfileCorner'
import SessionTimer from './SessionTimer'
import StartSessionDialog from './StartSessionDialog'
import './AppShell.css'

function AppShell() {
  const { startDialog } = useStudy()
  // Each page opens at its top, not wherever the previous page was scrolled to.
  const { pathname } = useLocation()
  const mainRef = useRef<HTMLElement>(null)
  useEffect(() => {
    mainRef.current?.scrollTo?.({ top: 0 })
  }, [pathname])

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <Logo />
          Dhruvast
        </div>

        <nav className="sidebar-nav" aria-label="Main">
          <NavLink to="/" end className="sidebar-link">
            Home
          </NavLink>
          {SECTION_LIST.map((section) => (
            <NavLink
              key={section.path}
              to={section.path}
              className={`sidebar-link${section.special ? ' sidebar-link-special' : ''}`}
              title={section.description}
            >
              {section.title}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <SessionTimer />
          <ProfileCorner />
          <NavLink to="/notices" className="sidebar-notices">
            Credits &amp; notices
          </NavLink>
        </div>
      </aside>

      <main ref={mainRef} className="app-main">
        <Outlet />
      </main>

      {startDialog && <StartSessionDialog preset={startDialog} />}
      <Celebration />
    </div>
  )
}

export default AppShell
