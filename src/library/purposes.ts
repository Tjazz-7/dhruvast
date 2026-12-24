import type { LibraryResource } from './subjects'

// Why a student is learning a subject, which changes what's most useful on
// each step: someone preparing for interviews needs practice problems on
// that exact topic, while someone building a project needs projects. The
// subject's general resources stay on every step either way.
export type PurposeId = 'interview' | 'exam' | 'build' | 'compete' | 'research'

// A step a purpose adds to the roadmap, before the topics or just before the goal.
export type PurposeStep = {
  title: string
  summary: string
  resources: LibraryResource[]
}

export type Purpose = {
  id: PurposeId
  // Shown as the heading over the matching resources, e.g. "For interview prep".
  label: string
  // Shown on the Goals page's choice buttons.
  choice: string
  // Words in a student's goal that mean this purpose.
  keywords: string[]
  // Resources for this purpose, by topic id. Only topics with something
  // genuinely specific are listed; the rest keep their general resources.
  topicResources: Record<string, LibraryResource[]>
  // Steps this purpose adds, by subject id.
  steps: Record<string, { before?: PurposeStep[]; after?: PurposeStep[] }>
}

const TIH = 'https://www.techinterviewhandbook.org'
const NEETCODE = 'https://neetcode.io/problems'
const ODIN = 'https://www.theodinproject.com/lessons'
const MIT_6006 = 'https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020'
const USACO = 'https://usaco.guide'
const CP_ALGORITHMS = 'https://cp-algorithms.com'

const usaco = (title: string, path: string): LibraryResource => ({
  title: `${title} — USACO Guide`,
  url: `${USACO}/${path}`,
  kind: 'article',
})

const practice = (problem: string, slug: string): LibraryResource => ({
  title: `Practice: ${problem} — NeetCode`,
  url: `${NEETCODE}/${slug}`,
  kind: 'interactive',
})

// Every link here was checked to load before it was added; `npm run
// check-links` re-checks them along with the rest of the library. NeetCode
// pages load in the browser, so they were checked there by their titles.
export const PURPOSES: Purpose[] = [
  {
    id: 'interview',
    label: 'For interview prep',
    choice: 'Interviews',
    keywords: [
      'interview', 'interviews', 'interviewing', 'leetcode', 'neetcode', 'internship', 'internships',
      'job', 'jobs', 'faang', 'recruiting', 'online assessment', 'hiring',
    ],
    topicResources: {
      'dsa-complexity': [
        { title: 'Algorithms study cheatsheet: what interviewers expect — Tech Interview Handbook', url: `${TIH}/algorithms/study-cheatsheet/`, kind: 'article' },
      ],
      'dsa-arrays-lists': [
        { title: 'Arrays in interviews: patterns and pitfalls — Tech Interview Handbook', url: `${TIH}/algorithms/array/`, kind: 'article' },
        { title: 'Linked lists in interviews — Tech Interview Handbook', url: `${TIH}/algorithms/linked-list/`, kind: 'article' },
        practice('Reverse Linked List', 'reverse-a-linked-list'),
      ],
      'dsa-binary-search': [
        { title: 'Sorting and searching in interviews — Tech Interview Handbook', url: `${TIH}/algorithms/sorting-searching/`, kind: 'article' },
        practice('Binary Search', 'binary-search'),
      ],
      'dsa-recursion': [
        { title: 'Recursion in interviews — Tech Interview Handbook', url: `${TIH}/algorithms/recursion/`, kind: 'article' },
        practice('Generate Parentheses', 'generate-parentheses'),
      ],
      'dsa-sorting': [
        { title: 'Sorting and searching in interviews — Tech Interview Handbook', url: `${TIH}/algorithms/sorting-searching/`, kind: 'article' },
        practice('Merge Intervals', 'merge-intervals'),
      ],
      'dsa-hashing': [
        { title: 'Hash tables in interviews — Tech Interview Handbook', url: `${TIH}/algorithms/hash-table/`, kind: 'article' },
        practice('Contains Duplicate', 'duplicate-integer'),
        practice('Two Sum', 'two-integer-sum'),
      ],
      'dsa-trees': [
        { title: 'Trees in interviews — Tech Interview Handbook', url: `${TIH}/algorithms/tree/`, kind: 'article' },
        practice('Maximum Depth of Binary Tree', 'depth-of-binary-tree'),
        practice('Valid Binary Search Tree', 'valid-binary-search-tree'),
      ],
      'dsa-graphs': [
        { title: 'Graphs in interviews — Tech Interview Handbook', url: `${TIH}/algorithms/graph/`, kind: 'article' },
        practice('Number of Islands', 'count-number-of-islands'),
      ],
      'dsa-shortest-paths': [
        practice('Network Delay Time (Dijkstra)', 'network-delay-time'),
      ],
      'dsa-dynamic-programming': [
        { title: 'Dynamic programming in interviews — Tech Interview Handbook', url: `${TIH}/algorithms/dynamic-programming/`, kind: 'article' },
        practice('Climbing Stairs', 'climbing-stairs'),
      ],
    },
    steps: {
      dsa: {
        before: [
          {
            title: 'How coding interviews work',
            summary:
              'What happens in a technical interview, what interviewers are really scoring, and a study plan to work through the topics ahead.',
            resources: [
              { title: 'Coding interview prep: the complete guide — Tech Interview Handbook', url: `${TIH}/coding-interview-prep/`, kind: 'article' },
              { title: 'Coding interview study plan — Tech Interview Handbook', url: `${TIH}/coding-interview-study-plan/`, kind: 'article' },
              { title: 'Techniques to use during the interview — Tech Interview Handbook', url: `${TIH}/coding-interview-techniques/`, kind: 'article' },
            ],
          },
        ],
        after: [
          {
            title: 'Timed practice and mock interviews',
            summary:
              'Knowing the ideas isn’t the same as using them under a clock while explaining yourself. Practice mixed problems timed, then out loud with another person.',
            resources: [
              { title: 'Grind 75: a week-by-week practice schedule — Tech Interview Handbook', url: `${TIH}/grind75/`, kind: 'interactive' },
              { title: 'NeetCode roadmap: problems grouped by pattern', url: 'https://neetcode.io/roadmap', kind: 'interactive' },
              { title: 'Mock interviews: how and where to practice — Tech Interview Handbook', url: `${TIH}/mock-interviews/`, kind: 'article' },
            ],
          },
        ],
      },
    },
  },
  {
    id: 'exam',
    label: 'For exam prep',
    choice: 'An exam or class',
    keywords: [
      'exam', 'exams', 'midterm', 'midterms', 'final exam', 'finals', 'quiz', 'quizzes', 'homework',
      'coursework', 'grade', 'grades',
    ],
    topicResources: {},
    steps: {
      dsa: {
        after: [
          {
            title: 'Practice exams under exam conditions',
            summary:
              'Work real past problems with a timer and no notes, then check your answers. Testing yourself is one of the most effective ways to make what you studied stick.',
            resources: [
              { title: 'Introduction to Algorithms: past quizzes with solutions — MIT OpenCourseWare', url: `${MIT_6006}/pages/quizzes/`, kind: 'course' },
              { title: 'Introduction to Algorithms: problem sets with solutions — MIT OpenCourseWare', url: `${MIT_6006}/pages/assignments/`, kind: 'course' },
              { title: 'Retrieval practice: why testing yourself works — RetrievalPractice.org', url: 'https://www.retrievalpractice.org/', kind: 'article' },
            ],
          },
        ],
      },
      ml: {
        after: [
          {
            title: 'Practice problems under exam conditions',
            summary:
              'Work real problem sets with a timer and no notes, then check your answers. Testing yourself is one of the most effective ways to make what you studied stick.',
            resources: [
              { title: 'Introduction to Machine Learning (6.036) — MIT OpenCourseWare', url: 'https://ocw.mit.edu/courses/6-036-introduction-to-machine-learning-fall-2020/', kind: 'course' },
              { title: 'CS229 syllabus, notes, and problem sets — Stanford', url: 'https://cs229.stanford.edu/syllabus-autumn2018.html', kind: 'course' },
              { title: 'Retrieval practice: why testing yourself works — RetrievalPractice.org', url: 'https://www.retrievalpractice.org/', kind: 'article' },
            ],
          },
        ],
      },
    },
  },
  {
    id: 'build',
    label: 'For building projects',
    choice: 'Building something',
    keywords: [
      'build', 'building', 'project', 'projects', 'portfolio', 'ship', 'hackathon', 'side project',
      'train a model', 'classifier', 'app', 'apps',
    ],
    topicResources: {
      'web-how-it-works': [
        { title: 'Build a server-backed site with Express — MDN', url: 'https://developer.mozilla.org/en-US/docs/Learn_web_development/Extensions/Server-side/Express_Nodejs/Tutorial_local_library_website', kind: 'course' },
      ],
      'web-html': [
        { title: 'Project: a recipe site — The Odin Project', url: `${ODIN}/foundations-recipes`, kind: 'interactive' },
        { title: 'Project: mark up a letter — MDN', url: 'https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Structuring_content/Marking_up_a_letter', kind: 'interactive' },
      ],
      'web-css': [
        { title: 'Project: a landing page — The Odin Project', url: `${ODIN}/foundations-landing-page`, kind: 'interactive' },
      ],
      'web-javascript': [
        { title: 'Project: rock paper scissors — The Odin Project', url: `${ODIN}/foundations-rock-paper-scissors`, kind: 'interactive' },
        { title: 'Project: a calculator — The Odin Project', url: `${ODIN}/foundations-calculator`, kind: 'interactive' },
      ],
      'web-accessibility': [
        { title: 'Easy checks: test your own site for accessibility — W3C', url: 'https://www.w3.org/WAI/test-evaluate/preliminary/', kind: 'article' },
      ],
      'web-react': [
        { title: 'Project: a CV builder in React — The Odin Project', url: `${ODIN}/node-path-react-new-cv-application`, kind: 'interactive' },
      ],
      'web-full-project': [
        { title: 'Project: a weather app using a real API — The Odin Project', url: `${ODIN}/javascript-weather-app`, kind: 'interactive' },
        { title: 'Real-world design challenges to build — Frontend Mentor', url: 'https://www.frontendmentor.io/challenges', kind: 'interactive' },
      ],
      'ml-what-is-ml': [
        { title: 'Intro to Machine Learning: build your first model — Kaggle Learn', url: 'https://www.kaggle.com/learn/intro-to-machine-learning', kind: 'course' },
      ],
      'ml-regression': [
        { title: 'Project: predict Titanic survival — Kaggle', url: 'https://www.kaggle.com/competitions/titanic', kind: 'interactive' },
      ],
      'ml-overfitting': [
        { title: 'Intermediate Machine Learning — Kaggle Learn', url: 'https://www.kaggle.com/learn/intermediate-machine-learning', kind: 'course' },
      ],
      'ml-gradient-descent': [
        { title: 'micrograd: build backpropagation from scratch — Andrej Karpathy', url: 'https://github.com/karpathy/micrograd', kind: 'other' },
      ],
      'ml-neural-networks': [
        { title: 'Neural Networks: Zero to Hero (build them in code) — Andrej Karpathy', url: 'https://karpathy.ai/zero-to-hero.html', kind: 'video' },
      ],
      'ml-deep-learning': [
        { title: 'Training an image classifier — PyTorch Tutorials', url: 'https://docs.pytorch.org/tutorials/beginner/blitz/cifar10_tutorial.html', kind: 'article' },
        { title: 'CS231n assignments and notes — Stanford', url: 'https://cs231n.github.io/', kind: 'course' },
      ],
      'ml-transformers': [
        { title: 'nanoGPT: train a small GPT yourself — Andrej Karpathy', url: 'https://github.com/karpathy/nanoGPT', kind: 'other' },
        { title: 'LLM Course: build with transformers — Hugging Face', url: 'https://huggingface.co/learn/llm-course', kind: 'course' },
      ],
    },
    steps: {},
  },
  {
    id: 'compete',
    label: 'For competitions',
    choice: 'Competitions',
    keywords: [
      'competition', 'competitions', 'competitive', 'compete', 'contest', 'contests', 'codeforces', 'icpc',
      'usaco', 'atcoder', 'olympiad', 'ioi', 'kaggle', 'leaderboard',
    ],
    topicResources: {
      'dsa-complexity': [usaco('Time complexity for contests', 'bronze/time-comp')],
      'dsa-arrays-lists': [usaco('Introduction to data structures', 'bronze/intro-ds')],
      'dsa-binary-search': [
        usaco('Binary search', 'silver/binary-search'),
        { title: 'Binary search — CP-Algorithms', url: `${CP_ALGORITHMS}/num_methods/binary_search.html`, kind: 'article' },
      ],
      'dsa-recursion': [usaco('Complete search with recursion', 'bronze/complete-rec')],
      'dsa-sorting': [usaco('Introduction to sorting', 'bronze/intro-sorting')],
      'dsa-hashing': [
        usaco('Hashing', 'gold/hashing'),
        { title: 'String hashing — CP-Algorithms', url: `${CP_ALGORITHMS}/string/string-hashing.html`, kind: 'article' },
      ],
      'dsa-trees': [usaco('Introduction to tree algorithms', 'silver/intro-tree')],
      'dsa-graphs': [
        usaco('Graph traversal', 'silver/graph-traversal'),
        { title: 'Breadth-first search — CP-Algorithms', url: `${CP_ALGORITHMS}/graph/breadth-first-search.html`, kind: 'article' },
      ],
      'dsa-shortest-paths': [
        usaco('Shortest paths with non-negative edge weights', 'gold/shortest-paths'),
        { title: "Dijkstra's algorithm — CP-Algorithms", url: `${CP_ALGORITHMS}/graph/dijkstra.html`, kind: 'article' },
      ],
      'dsa-dynamic-programming': [
        usaco('Introduction to dynamic programming', 'gold/intro-dp'),
        { title: 'Introduction to dynamic programming — CP-Algorithms', url: `${CP_ALGORITHMS}/dynamic_programming/intro-to-dp.html`, kind: 'article' },
      ],
      'ml-what-is-ml': [
        { title: 'Getting-started competition: Digit Recognizer — Kaggle', url: 'https://www.kaggle.com/competitions/digit-recognizer', kind: 'interactive' },
      ],
    },
    steps: {
      dsa: {
        before: [
          {
            title: 'How programming contests work',
            summary:
              'Contests reward solving well-known problem patterns fast and correctly. Start with how contests are scored and a guide to practicing that actually builds skill.',
            resources: [
              { title: 'USACO Guide: a free, structured path through contest topics', url: `${USACO}/`, kind: 'course' },
              usaco('How to practice', 'general/practicing'),
              { title: "Competitive Programmer's Handbook — Antti Laaksonen (free book)", url: 'https://cses.fi/book/book.pdf', kind: 'book' },
            ],
          },
        ],
        after: [
          {
            title: 'Compete: timed contests and problem sets',
            summary:
              'Put it together under contest conditions: work through a graded problem set, then enter real rated contests and review the problems you couldn’t solve.',
            resources: [
              { title: 'CSES Problem Set: 300+ classic problems by topic', url: 'https://cses.fi/problemset/', kind: 'interactive' },
              { title: 'AtCoder: weekly rated contests, beginner-friendly', url: 'https://atcoder.jp/contests/', kind: 'interactive' },
            ],
          },
        ],
      },
      ml: {
        after: [
          {
            title: 'Enter a Kaggle competition',
            summary:
              'Real data, a leaderboard, and other people’s notebooks to learn from. Start with a getting-started competition, then try a live one.',
            resources: [
              { title: 'Titanic: the classic first competition — Kaggle', url: 'https://www.kaggle.com/competitions/titanic', kind: 'interactive' },
              { title: 'All competitions — Kaggle', url: 'https://www.kaggle.com/competitions', kind: 'interactive' },
            ],
          },
        ],
      },
    },
  },
  {
    id: 'research',
    label: 'For reading research',
    choice: 'Reading research',
    keywords: [
      'research', 'paper', 'papers', 'arxiv', 'publish', 'publication', 'phd', 'academic', 'grad school',
      'literature', 'state of the art',
    ],
    topicResources: {
      'ml-gradient-descent': [
        { title: 'Adam: A Method for Stochastic Optimization — Kingma & Ba (paper)', url: 'https://arxiv.org/abs/1412.6980', kind: 'paper' },
      ],
      'ml-overfitting': [
        { title: 'Dropout: A Simple Way to Prevent Neural Networks from Overfitting — Srivastava et al., JMLR (paper)', url: 'https://jmlr.org/papers/v15/srivastava14a.html', kind: 'paper' },
        { title: 'Understanding Deep Learning Requires Rethinking Generalization — Zhang et al. (paper)', url: 'https://arxiv.org/abs/1611.03530', kind: 'paper' },
      ],
      'ml-deep-learning': [
        { title: 'ImageNet Classification with Deep CNNs (AlexNet) — Krizhevsky et al., NeurIPS (paper)', url: 'https://papers.nips.cc/paper/2012/hash/c399862d3b9d6b76c8436e924a68c45b-Abstract.html', kind: 'paper' },
        { title: 'Deep Residual Learning for Image Recognition (ResNet) — He et al. (paper)', url: 'https://arxiv.org/abs/1512.03385', kind: 'paper' },
      ],
      'ml-transformers': [
        { title: 'Language Models are Few-Shot Learners (GPT-3) — Brown et al. (paper)', url: 'https://arxiv.org/abs/2005.14165', kind: 'paper' },
      ],
    },
    steps: {
      ml: {
        before: [
          {
            title: 'How to read a research paper',
            summary:
              'Papers aren’t read front to back. A three-pass method gets you the main idea in minutes and tells you when a paper is worth the deep read.',
            resources: [
              { title: 'How to Read a Paper — S. Keshav', url: 'https://web.stanford.edu/class/ee384m/Handouts/HowtoReadPaper.pdf', kind: 'paper' },
              { title: 'Distill: clear, interactive explanations of ML research', url: 'https://distill.pub/', kind: 'article' },
            ],
          },
        ],
      },
    },
  },
]

export function findPurpose(id: string | undefined): Purpose | undefined {
  return PURPOSES.find((purpose) => purpose.id === id)
}

// The purposes that have something to offer for a subject.
export function purposesFor(subjectId: string): Purpose[] {
  return PURPOSES.filter(
    (purpose) =>
      purpose.steps[subjectId] !== undefined ||
      Object.keys(purpose.topicResources).some((topicId) => topicId.startsWith(`${subjectId}-`)),
  )
}
