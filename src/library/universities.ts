import { SUBJECTS, type Topic } from './subjects'

// Universities Dhruvast knows the real courses of, so a roadmap step can point
// to the course that teaches it there. Other universities get web searches
// instead (see universityLinks in profile.ts).
//
// Every course below was checked against the official catalog
// (catalog.illinois.edu) on 2026-11-18, and each link loads; `npm run
// check-links` re-checks them. Links are to pages that stay put from term to
// term: Course Explorer's list of terms (pick one to see who teaches it), and
// course websites whose address forwards to the current semester.

export type UniversityCourse = {
  code: string
  name: string
  website?: string
}

export type University = {
  id: string
  name: string
  // Other ways students write it, all lower case, so a typed name still matches.
  aliases: string[]
  // A page listing all of its CS courses, for steps no course is mapped to.
  catalogUrl: string
  // Where "<department>/<number>" lists every term a course runs, with who teaches it.
  scheduleUrl: string
  // The official catalog page for a department, like "CS", with each course's
  // current name; the link check compares the names here against it.
  departmentCatalogUrl: (department: string) => string
  courses: Record<string, UniversityCourse>
  // Library topic id → the codes of courses that teach it, the best fit first.
  topicCourses: Record<string, string[]>
}

const GRAINGER = 'https://courses.grainger.illinois.edu'

const UIUC_COURSES: UniversityCourse[] = [
  { code: 'CS 101', name: 'Intro Computing: Engrg & Sci', website: `${GRAINGER}/cs101/` },
  { code: 'CS 128', name: 'Introduction to Computer Science II', website: 'https://cs128.org/' },
  { code: 'CS 173', name: 'Discrete Structures', website: `${GRAINGER}/cs173/` },
  { code: 'CS 222', name: 'Software Design Lab' },
  { code: 'CS 225', name: 'Data Structures', website: `${GRAINGER}/cs225/` },
  { code: 'CS 233', name: 'Computer Architecture' },
  { code: 'CS 341', name: 'System Programming', website: 'https://cs341.cs.illinois.edu/' },
  { code: 'CS 361', name: 'Probability & Statistics for Computer Science' },
  { code: 'CS 374', name: 'Introduction to Algorithms & Models of Computation', website: `${GRAINGER}/cs374/` },
  { code: 'CS 407', name: 'Cryptography' },
  { code: 'CS 409', name: 'The Art of Web Programming', website: `${GRAINGER}/cs409/` },
  { code: 'CS 411', name: 'Database Systems', website: `${GRAINGER}/cs411/` },
  { code: 'CS 423', name: 'Operating Systems Design', website: `${GRAINGER}/cs423/` },
  { code: 'CS 425', name: 'Distributed Systems', website: `${GRAINGER}/cs425/` },
  { code: 'CS 426', name: 'Compiler Construction' },
  { code: 'CS 427', name: 'Software Engineering I', website: `${GRAINGER}/cs427/` },
  { code: 'CS 438', name: 'Computer Networks' },
  { code: 'CS 441', name: 'Applied Machine Learning', website: `${GRAINGER}/cs441/` },
  { code: 'CS 444', name: 'Deep Learning for Computer Vision' },
  { code: 'CS 446', name: 'Machine Learning', website: `${GRAINGER}/cs446/` },
  { code: 'CS 447', name: 'Natural Language Processing' },
  { code: 'CS 461', name: 'Computer Security I', website: `${GRAINGER}/cs461/` },
  { code: 'MATH 257', name: 'Linear Algebra with Computational Applications' },
  { code: 'MATH 415', name: 'Applied Linear Algebra' },
]

const WEB = ['CS 409']
const ML_BASICS = ['CS 441', 'CS 446']
const PYTHON = ['CS 101']
const DATABASES = ['CS 411']
const OS = ['CS 341', 'CS 423']
const NETWORKS = ['CS 438']
const SECURITY = ['CS 461']
const TEAMWORK = ['CS 222', 'CS 427']

export const UIUC: University = {
  id: 'uiuc',
  name: 'University of Illinois Urbana-Champaign',
  aliases: [
    'uiuc',
    'illinois',
    'u of i',
    'uofi',
    'university of illinois',
    'university of illinois urbana-champaign',
    'university of illinois at urbana-champaign',
    'university of illinois urbana champaign',
  ],
  catalogUrl: 'https://catalog.illinois.edu/courses-of-instruction/cs/',
  scheduleUrl: 'https://courses.illinois.edu/schedule/terms',
  departmentCatalogUrl: (department) => `https://catalog.illinois.edu/courses-of-instruction/${department.toLowerCase()}/`,
  courses: Object.fromEntries(UIUC_COURSES.map((course) => [course.code, course])),
  topicCourses: {
    'dsa-discrete': ['CS 173'],
    'dsa-complexity': ['CS 225', 'CS 374'],
    'dsa-arrays-lists': ['CS 225', 'CS 128'],
    'dsa-binary-search': ['CS 225'],
    'dsa-recursion': ['CS 173', 'CS 374'],
    'dsa-sorting': ['CS 225', 'CS 374'],
    'dsa-hashing': ['CS 225'],
    'dsa-trees': ['CS 225'],
    'dsa-graphs': ['CS 225', 'CS 374'],
    'dsa-shortest-paths': ['CS 374'],
    'dsa-dynamic-programming': ['CS 374'],
    'dsa-theory': ['CS 374'],
    'web-how-it-works': WEB,
    'web-html': WEB,
    'web-css': WEB,
    'web-javascript': WEB,
    'web-accessibility': WEB,
    'web-react': WEB,
    'web-full-project': WEB,
    'ml-linear-algebra': ['MATH 257', 'MATH 415'],
    'ml-probability': ['CS 361'],
    'ml-what-is-ml': ML_BASICS,
    'ml-regression': ML_BASICS,
    'ml-gradient-descent': ML_BASICS,
    'ml-overfitting': ML_BASICS,
    'ml-neural-networks': ['CS 446', 'CS 444'],
    'ml-deep-learning': ['CS 444', 'CS 446'],
    'ml-transformers': ['CS 447'],
    'py-first-programs': PYTHON,
    'py-control-flow': PYTHON,
    'py-functions': PYTHON,
    'py-collections': PYTHON,
    'py-strings-files': PYTHON,
    'py-errors': PYTHON,
    'py-classes': PYTHON,
    'py-libraries': PYTHON,
    'db-relational': DATABASES,
    'db-select': DATABASES,
    'db-joins': DATABASES,
    'db-aggregates': DATABASES,
    'db-design': DATABASES,
    'db-indexes': DATABASES,
    'db-transactions': DATABASES,
    'sys-binary': ['CS 233'],
    'sys-gates': ['CS 233'],
    'sys-cpu': ['CS 233'],
    'sys-memory': ['CS 233', 'CS 341'],
    'sys-c': ['CS 341'],
    'sys-compilers': ['CS 426'],
    'sys-processes': OS,
    'sys-virtual-memory': OS,
    'sys-concurrency': OS,
    'sys-files': OS,
    'sys-distributed': ['CS 425'],
    'net-layers': NETWORKS,
    'net-ip': NETWORKS,
    'net-tcp': NETWORKS,
    'net-web-protocols': NETWORKS,
    'net-sockets': ['CS 438', 'CS 341'],
    'sec-mindset': SECURITY,
    'sec-web': SECURITY,
    'sec-crypto': ['CS 407', 'CS 461'],
    'sec-auth': SECURITY,
    'swe-shell': ['CS 341'],
    'swe-git': TEAMWORK,
    'swe-collab': TEAMWORK,
    'swe-testing': ['CS 128', 'CS 427'],
    'swe-debugging': ['CS 128', 'CS 341'],
    'swe-code-review': TEAMWORK,
    'swe-design': ['CS 427'],
    'swe-at-scale': ['CS 425'],
  },
}

export const UNIVERSITIES: University[] = [UIUC]

export function findUniversity(id: string | undefined): University | undefined {
  return UNIVERSITIES.find((university) => university.id === id)
}

// A typed name like "UIUC" or "University of Illinois" means a university
// Dhruvast knows.
export function universityFromName(name: string): University | undefined {
  const typed = name.trim().toLowerCase().replace(/\s+/g, ' ')
  if (!typed) return undefined
  return UNIVERSITIES.find((university) => university.aliases.includes(typed))
}

// The library topic a roadmap step is about: the same title, or failing that
// (a step the student renamed or wrote), a topic whose keyword is in its title.
export function topicForStep(title: string): Topic | undefined {
  const allTopics = SUBJECTS.flatMap((subject) => subject.topics)
  const wanted = title.trim().toLowerCase()
  if (!wanted) return undefined
  const sameTitle = allTopics.find((topic) => topic.title.toLowerCase() === wanted)
  if (sameTitle) return sameTitle
  // The longest keyword wins, so "binary search trees" means trees, not binary search.
  const words = asWords(wanted)
  let best: { topic: Topic; length: number } | undefined
  for (const topic of allTopics) {
    for (const keyword of topic.keywords) {
      const phrase = asWords(keyword)
      if (words.includes(phrase) && phrase.length > (best?.length ?? 0)) best = { topic, length: phrase.length }
    }
  }
  return best?.topic
}

// Lower case words between single spaces, so whole words can be matched.
function asWords(text: string): string {
  return ` ${text.toLowerCase().replace(/[^a-z0-9+#]+/g, ' ').trim()} `
}

export type CourseLink = {
  course: UniversityCourse
  // Course Explorer: every term it's offered, and who teaches it each term.
  explorerUrl: string
}

export function coursesForStep(university: University, title: string): CourseLink[] {
  const topic = topicForStep(title)
  const codes = topic ? (university.topicCourses[topic.id] ?? []) : []
  return codes.map((code) => {
    const [department, number] = code.split(' ')
    return { course: university.courses[code], explorerUrl: `${university.scheduleUrl}/${department}/${number}` }
  })
}
