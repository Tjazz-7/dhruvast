import { useMemo, useState, type FormEvent } from 'react'
import {
  loadProfile,
  MAX_PROFILE_FIELD,
  profileStats,
  saveProfile,
  weekLabel,
  type Profile,
} from '../profile/profile'
import { UNIVERSITIES } from '../library/universities'
import { formatDateKey } from '../study/dates'
import { formatMinutes } from '../study/progress'
import { useStudy } from '../study/context'
import Modal from './Modal'
import './ProfileCorner.css'

const OTHER_UNIVERSITY = 'other'

// A small profile in the corner of the app: the student's name and
// university, and how far they've come.
function ProfileCorner() {
  const [profile, setProfile] = useState<Profile>(loadProfile)
  const [open, setOpen] = useState(false)
  const initial = profile.name.charAt(0).toUpperCase() || '✦'

  return (
    <>
      <button
        type="button"
        className="profile-corner"
        aria-label={profile.name ? `Your profile: ${profile.name}` : 'Your profile'}
        onClick={() => setOpen(true)}
      >
        <span className="profile-avatar" aria-hidden="true">
          {initial}
        </span>
        <span className="profile-corner-name">{profile.name || 'Your profile'}</span>
      </button>
      {open && <ProfileDialog profile={profile} onSave={setProfile} onClose={() => setOpen(false)} />}
    </>
  )
}

function ProfileDialog({
  profile,
  onSave,
  onClose,
}: {
  profile: Profile
  onSave: (profile: Profile) => void
  onClose: () => void
}) {
  const { sessions, now } = useStudy()
  const stats = useMemo(() => profileStats(sessions, new Date(now)), [sessions, now])
  const [name, setName] = useState(profile.name)
  // A university from the list (by id), "other" with a typed name, or none.
  const [universityChoice, setUniversityChoice] = useState(
    profile.universityId ?? (profile.university ? OTHER_UNIVERSITY : ''),
  )
  const [otherUniversity, setOtherUniversity] = useState(profile.universityId ? '' : profile.university)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')
  const busiestWeek = Math.max(...stats.weeks.map((w) => w.minutes), 1)

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    if (universityChoice === OTHER_UNIVERSITY && !otherUniversity.trim()) {
      setError('Type your university’s name, or choose “Not set”.')
      return
    }
    const cleaned = saveProfile(
      universityChoice === OTHER_UNIVERSITY
        ? { name, university: otherUniversity }
        : { name, university: '', universityId: universityChoice || undefined },
    )
    setName(cleaned.name)
    // A typed name Dhruvast recognizes, like "UIUC", becomes that list choice.
    setUniversityChoice(cleaned.universityId ?? (cleaned.university ? OTHER_UNIVERSITY : ''))
    setOtherUniversity(cleaned.universityId ? '' : cleaned.university)
    onSave(cleaned)
    setSaved(true)
  }

  const edited = () => {
    setSaved(false)
    setError('')
  }

  return (
    <Modal labelledBy="profile-title" className="profile-dialog" onClose={onClose}>
      <h2 id="profile-title">{profile.name || 'Your profile'}</h2>
      {profile.university && <p className="profile-university">{profile.university}</p>}

      <form className="profile-form" onSubmit={handleSubmit}>
        <label>
          Name
          <input
            value={name}
            maxLength={MAX_PROFILE_FIELD}
            autoComplete="given-name"
            onChange={(e) => {
              setName(e.target.value)
              edited()
            }}
          />
        </label>
        <label>
          University
          <select
            value={universityChoice}
            onChange={(e) => {
              setUniversityChoice(e.target.value)
              edited()
            }}
          >
            <option value="">Not set</option>
            {UNIVERSITIES.map((university) => (
              <option key={university.id} value={university.id}>
                {university.name}
              </option>
            ))}
            <option value={OTHER_UNIVERSITY}>Another university…</option>
          </select>
        </label>
        {universityChoice === OTHER_UNIVERSITY && (
          <label>
            Your university’s name
            <input
              value={otherUniversity}
              maxLength={MAX_PROFILE_FIELD}
              autoComplete="organization"
              onChange={(e) => {
                setOtherUniversity(e.target.value)
                edited()
              }}
            />
          </label>
        )}
        {universityChoice && universityChoice !== OTHER_UNIVERSITY && (
          <p className="profile-hint">Roadmap steps will show the courses here that teach them.</p>
        )}
        {universityChoice === OTHER_UNIVERSITY && (
          <p className="profile-hint">
            Dhruvast doesn’t have this university’s courses yet, so steps will offer web searches for them.
          </p>
        )}
        {error && (
          <p className="profile-error" role="alert">
            {error}
          </p>
        )}
        <div className="profile-form-row">
          <button type="submit" className="modal-button primary">
            Save
          </button>
          <span className="profile-saved" role="status">
            {saved ? 'Saved' : ''}
          </span>
        </div>
      </form>

      <section className="profile-stats" aria-labelledby="profile-stats-title">
        <h3 id="profile-stats-title">How far you’ve come</h3>
        {stats.sessionCount === 0 ? (
          <p className="profile-empty">No study time yet. Your first session will show up here.</p>
        ) : (
          <>
            <dl className="profile-readouts">
              <div>
                <dt>Total studied</dt>
                <dd>{formatMinutes(stats.totalMinutes)}</dd>
              </div>
              <div>
                <dt>Sessions</dt>
                <dd>{stats.sessionCount}</dd>
              </div>
              <div>
                <dt>Day streak</dt>
                <dd>{stats.streak}</dd>
              </div>
            </dl>
            {stats.firstDayKey && (
              <p className="profile-since">Studying since {formatDateKey(stats.firstDayKey)}</p>
            )}
            <p className="profile-weeks-caption">Each bar is one week, labeled by the Monday it starts.</p>
            <ol className="profile-weeks" aria-label="Study time in each of the last six weeks">
              {stats.weeks.map((week, i) => {
                const label = i === stats.weeks.length - 1 ? 'This week' : `Week of ${formatDateKey(week.startKey)}`
                return (
                  <li key={week.startKey} aria-label={`${label}: ${formatMinutes(week.minutes)}`}>
                    <span className="profile-week-bar" style={{ height: `${(week.minutes / busiestWeek) * 100}%` }}>
                      {week.minutes > 0 && (
                        <span className="profile-week-time" aria-hidden="true">
                          {formatMinutes(week.minutes)}
                        </span>
                      )}
                    </span>
                    <span className="profile-week-label" aria-hidden="true">
                      {weekLabel(week.startKey)}
                    </span>
                  </li>
                )
              })}
            </ol>
          </>
        )}
      </section>

      <div className="profile-form-row profile-close">
        <button type="button" className="modal-button" onClick={onClose}>
          Close
        </button>
      </div>
    </Modal>
  )
}

export default ProfileCorner
