import { findSubject, loadGoal } from '../library/planner'
import { goalOf, loadRoadmap } from '../roadmap/model'
import type { StudySession } from './sessions'

export type StudySource = 'roadmap' | 'own'

// Study time comes in exactly two kinds. A session belongs to the roadmap only
// if it was tied to a roadmap step, so a topic's name can never move hours from
// one kind to the other, and older sessions sort themselves.
export function sourceOf(session: Pick<StudySession, 'stepId'>): StudySource {
  return session.stepId ? 'roadmap' : 'own'
}

export function splitBySource(sessions: StudySession[]): Record<StudySource, StudySession[]> {
  return {
    roadmap: sessions.filter((s) => sourceOf(s) === 'roadmap'),
    own: sessions.filter((s) => sourceOf(s) === 'own'),
  }
}

// The subject a roadmap's study sessions count toward: the library subject
// the goal was built from, or the goal's own name for a hand-built roadmap.
export function roadmapSubject(): string | null {
  const goal = loadGoal()
  const fromLibrary = goal ? findSubject(goal.subjectId)?.title : undefined
  if (fromLibrary) return fromLibrary
  const roadmap = loadRoadmap()
  return roadmap ? goalOf(roadmap) || null : null
}
