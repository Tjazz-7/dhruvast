import { describe, expect, it } from 'vitest'
import { SUBJECTS } from './subjects'
import { coursesForStep, topicForStep, UIUC, universityFromName } from './universities'

describe('UIUC courses', () => {
  it('has a course for every topic in the library', () => {
    const topics = SUBJECTS.flatMap((subject) => subject.topics.map((topic) => topic.id))
    expect(topics.filter((id) => !UIUC.topicCourses[id]?.length)).toEqual([])
  })

  it('only maps topics to courses it lists, and topics that exist', () => {
    const topics = new Set(SUBJECTS.flatMap((subject) => subject.topics.map((topic) => topic.id)))
    for (const [topicId, codes] of Object.entries(UIUC.topicCourses)) {
      expect(topics.has(topicId), topicId).toBe(true)
      for (const code of codes) expect(UIUC.courses[code], `${topicId}: ${code}`).toBeTruthy()
    }
  })

  it('links each course to its Course Explorer page', () => {
    const [first] = coursesForStep(UIUC, 'Hash tables')
    expect(first.course.code).toBe('CS 225')
    expect(first.explorerUrl).toBe('https://courses.illinois.edu/schedule/terms/CS/225')
  })
})

describe('matching a step to a topic', () => {
  it('uses the topic with the same title', () => {
    expect(topicForStep('Dynamic programming')?.id).toBe('dsa-dynamic-programming')
  })

  it('falls back to keywords for steps with other names', () => {
    expect(topicForStep('What recursion is')?.id).toBe('dsa-recursion')
    expect(topicForStep('The call stack')?.id).toBe('dsa-recursion')
    expect(topicForStep('Breadth-first search practice')?.id).toBe('dsa-graphs')
  })

  it('prefers the longest keyword', () => {
    expect(topicForStep('Balanced binary search trees')?.id).toBe('dsa-trees')
  })

  it('matches nothing for a step it knows nothing about', () => {
    expect(topicForStep('Practice problems')).toBeUndefined()
    expect(coursesForStep(UIUC, 'Practice problems')).toEqual([])
  })
})

describe('recognizing a typed university name', () => {
  it('knows the usual names for UIUC', () => {
    for (const name of ['UIUC', 'uiuc', '  University of Illinois ', 'Illinois', 'University of Illinois at Urbana-Champaign']) {
      expect(universityFromName(name)?.id, name).toBe('uiuc')
    }
  })

  it('leaves other universities alone', () => {
    expect(universityFromName('Purdue University')).toBeUndefined()
    expect(universityFromName('')).toBeUndefined()
  })
})
