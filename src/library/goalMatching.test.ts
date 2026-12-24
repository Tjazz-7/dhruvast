import { describe, expect, it } from 'vitest'
import { goalFromStatement, suggestSubject } from './planner'

// Goals a CS student might type, and where each must land. The owner wanted few
// ways for a goal to fail, so every wrong match here is a test failure: a goal
// the library can't serve must get null (the page then offers a roadmap of the
// student's own) rather than the nearest subject wearing the goal's name.
// When a subject is added, its goals move from null to that subject.
const GOALS: [goal: string, subjectId: string | null][] = [
  // Data Structures & Algorithms
  ['I want to feel confident with data structures before interviews', 'dsa'],
  ['Prepare for the USACO competition', 'dsa'],
  ['Understand recursion', 'dsa'],
  ['Get better at LeetCode', 'dsa'],
  ['Learn dynamic programming', 'dsa'],
  ['Pass my data structures class', 'dsa'],
  ['Learn graphs and BFS', 'dsa'],
  ['Understand big-o notation', 'dsa'],
  ['How does Google Maps find the shortest route', 'dsa'],
  ['Learn hash tables', 'dsa'],
  // Web Development
  ['Learn to make a website', 'web'],
  ['Build my portfolio site with React', 'web'],
  ['Learn HTML and CSS', 'web'],
  ['Understand how JavaScript works', 'web'],
  ['Make my site accessible for screen readers', 'web'],
  ['Become a front end developer', 'web'],
  // Machine Learning
  ['Learn machine learning', 'ml'],
  ['Understand neural networks', 'ml'],
  ['Build an image classifier', 'ml'],
  ['How do LLMs like GPT work', 'ml'],
  ['Learn linear regression', 'ml'],
  ['Understand gradient descent', 'ml'],
  ['Get into AI', 'ml'],
  // Programming fundamentals (Python), added 2026-11-10
  ['Learn Python for the first time', 'python'],
  ['I want to learn to code', 'python'],
  ['Understand loops and functions in Python', 'python'],
  ['Learn object-oriented programming in Python', 'python'],
  ['Automate boring tasks with Python', 'python'],
  ['Learn Python for machine learning', 'ml'], // ties go to the older subject
  // Databases & SQL
  ['Learn SQL and databases', 'databases'],
  ['Understand how database indexes make queries fast', 'databases'],
  ['Write SQL joins', 'databases'],
  ['Design a database schema for my app', 'databases'],
  ['Write SQL queries with joins and design a database', 'databases'],
  ['Learn PostgreSQL', 'databases'],
  // Computer systems
  ['I want to learn operating systems', 'systems'],
  ['Learn how CPUs work', 'systems'],
  ['Learn Rust for systems programming', 'systems'],
  ['Understand virtual memory and paging', 'systems'],
  ['Learn C and pointers', 'systems'],
  ['Understand threads and concurrency', 'systems'],
  ['Learn computer architecture', 'systems'],
  // Networks & security
  ['Get good at cybersecurity', 'networks-security'],
  ['Understand computer networks', 'networks-security'],
  ['Learn how TCP and DNS work', 'networks-security'],
  ['Prepare for capture the flag competitions', 'networks-security'],
  ['Learn about SQL injection and XSS', 'networks-security'],
  ['Understand encryption', 'networks-security'],
  ['Learn network routing', 'networks-security'],
  // Software engineering practice
  ['Learn git and the command line', 'swe'],
  ['Get better at writing unit tests', 'swe'],
  ['Learn to debug my code', 'swe'],
  ['Make my first open source pull request', 'swe'],
  ['Learn design patterns', 'swe'],
  ['Become a better software engineer', 'swe'],
  // Interview goals: the subject named wins, and with none named, Data
  // Structures, where interview prep lives. Regression (the owner, 2026-11-15):
  // 'I want to ace my SQL interview' went to Data Structures.
  ['I want to ace my SQL interview', 'databases'],
  ['Prepare for coding interviews', 'dsa'],
  ['Practice data structures for interviews', 'dsa'],
  ['Python interview questions', 'python'],
  ['Machine learning interview prep', 'ml'],
  ['Networking interview questions', 'networks-security'],
  ['System design interview with databases', 'databases'],
  // Gaps the owner found (2026-11-29): topics now in the library, and goals a
  // loose word sent to the wrong subject ("class", "scripting").
  ['I want to learn about compilers', 'systems'],
  ['Understand how compilers work', 'systems'],
  ['How do interpreters work', 'systems'],
  ['Learn distributed systems', 'systems'],
  ['Computer architecture for my class', 'systems'],
  ['Pass my discrete math exam', 'dsa'],
  ['Learn theory of computation', 'dsa'],
  ['Understand automata and Turing machines', 'dsa'],
  ['What is NP-completeness', 'dsa'],
  ['Probability for machine learning', 'ml'],
  ['Learn bash scripting', 'swe'],
  // Not in the library yet (batch 3 will move some of these)
  ['I want to make games in Unity', null],
  ['Build an iPhone app', null],
  ['Learn computer graphics and shaders', null],
  ['Learn cloud computing with AWS', null],
  ['Make a Discord bot', null],
  ['Learn to bake bread', null],
]

describe('matching a goal to a subject', () => {
  it.each(GOALS)('“%s” → %s', (goal, subjectId) => {
    expect(suggestSubject(goal)).toBe(subjectId)
  })
})

describe('rewriting the goal on the roadmap', () => {
  const previous = { statement: 'Understand recursion', subjectId: 'dsa', startLevel: 1 as const, targetLevel: 2 as const }

  // Regression: an unmatched goal fell back to the previous subject, so
  // "Learn SQL and databases" rebuilt a Data Structures roadmap under that name.
  it('offers no rebuild for a goal outside the library, whatever came before', () => {
    expect(goalFromStatement('Build an iPhone app', previous)).toBeNull()
  })

  it('rebuilds into the subject the new goal names', () => {
    expect(goalFromStatement('Learn SQL and databases', previous)?.subjectId).toBe('databases')
  })

  it('keeps the levels when the new goal still fits a subject', () => {
    expect(goalFromStatement('Learn graphs', { ...previous, startLevel: 2, targetLevel: 3 })).toMatchObject({
      subjectId: 'dsa',
      startLevel: 2,
      targetLevel: 3,
    })
  })
})
