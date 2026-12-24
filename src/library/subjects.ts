import type { ResourceKind } from '../roadmap/model'
import { ENGINEERING_SUBJECTS } from './engineeringSubjects'

export type Level = 1 | 2 | 3

export type LibraryResource = {
  title: string
  url: string
  kind: ResourceKind
}

export type Topic = {
  id: string
  title: string
  level: Level
  prerequisites: string[]
  // A broader area a student can pick on the Goals page to narrow the roadmap.
  category: string
  // Words in a student's goal that mean they want this topic specifically.
  keywords: string[]
  // Shown as the step's "why it matters": the significance, or the beautiful
  // idea at its heart, so a step is more than a reading assignment.
  summary: string
  resources: LibraryResource[]
}

export type Subject = {
  id: string
  title: string
  description: string
  // Words in a student's goal that point to this subject.
  keywords: string[]
  topics: Topic[]
}

// A subject's categories in the order its topics first use them.
export function categoriesOf(subject: Subject): string[] {
  return [...new Set(subject.topics.map((topic) => topic.category))]
}

const ERICKSON ='https://jeffe.cs.illinois.edu/teaching/algorithms'
const ODS = 'https://opendatastructures.org/ods-java'
const MIT_6006 = 'https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/'
const KHAN = 'https://www.khanacademy.org/computing/computer-science/algorithms'
const MLCC = 'https://developers.google.com/machine-learning/crash-course'
const ISLR = 'https://www.statlearning.com/'

// Every link here was checked to load before it was added (re-check them all
// with `npm run check-links`). Reading comes from formal sources — university
// courses and textbooks, official docs, and papers — rather than
// encyclopedias; each topic also offers other ways in (lectures to watch,
// interactive tools to try) so students can choose how to learn it.
export const SUBJECTS: Subject[] = [
  {
    id: 'dsa',
    title: 'Data Structures & Algorithms',
    description: 'How to organize data and solve problems efficiently — the heart of most CS degrees and technical interviews.',
    keywords: [
      'algorithm', 'algorithms', 'data structure', 'data structures', 'dsa', 'interview', 'interviews',
      'leetcode', 'sorting', 'recursion', 'tree', 'trees', 'graph', 'graphs', 'hash', 'complexity',
      'big-o', 'big o', 'java', 'efficient', 'competitive programming', 'dijkstra',
      'dynamic programming', 'binary search', 'linked list', 'linked lists', 'hash table', 'hash tables',
      'competitive', 'contest', 'contests', 'codeforces', 'icpc', 'usaco', 'atcoder', 'olympiad', 'ioi',
      'shortest path', 'shortest route', 'pathfinding', 'route', 'routes', 'google maps', 'navigation',
    ],
    topics: [
      {
        id: 'dsa-discrete',
        category: 'Math foundations',
        title: 'Discrete math: logic, proofs, and counting',
        level: 1,
        prerequisites: [],
        keywords: [
          'discrete math', 'discrete mathematics', 'discrete structures', 'proofs', 'proof', 'induction',
          'mathematical induction', 'combinatorics', 'counting', 'set theory', 'logic and proofs',
        ],
        summary:
          'Proofs are how you know an algorithm is right before you ever run it, and counting is how you know how long it will take.',
        resources: [
          { title: 'Mathematics for Computer Science — Lehman, Leighton & Meyer (MIT, free)', url: 'https://courses.csail.mit.edu/6.042/spring18/mcs.pdf', kind: 'book' },
          { title: 'Discrete Mathematics: An Open Introduction — Oscar Levin (free)', url: 'https://discrete.openmathbooks.org/dmoi3.html', kind: 'book' },
          { title: 'MIT 6.042J Mathematics for Computer Science', url: 'https://ocw.mit.edu/courses/6-042j-mathematics-for-computer-science-spring-2015/', kind: 'course' },
        ],
      },
      {
        id: 'dsa-complexity',
        category: 'Analyzing efficiency',
        title: 'Big-O: how algorithms grow',
        level: 1,
        prerequisites: [],
        keywords: ['big-o', 'big o', 'complexity', 'runtime', 'running time', 'asymptotic', 'time complexity'],
        summary:
          'Why one solution finishes instantly while another takes years on the same input — the single idea that lets you compare algorithms without running them.',
        resources: [
          { title: 'Asymptotic notation — Khan Academy (with Dartmouth)', url: `${KHAN}/asymptotic-notation/a/asymptotic-notation`, kind: 'course' },
          { title: 'Algorithms, Introduction — Jeff Erickson, Illinois', url: `${ERICKSON}/book/00-intro.pdf`, kind: 'book' },
          { title: "CS50x Week 3: Algorithms (lecture) — Harvard", url: 'https://cs50.harvard.edu/x/weeks/3/', kind: 'video' },
          { title: 'CS50x — Harvard University', url: 'https://cs50.harvard.edu/x/', kind: 'course' },
        ],
      },
      {
        id: 'dsa-arrays-lists',
        category: 'Data structures',
        title: 'Arrays and linked lists',
        level: 1,
        prerequisites: ['dsa-complexity'],
        keywords: ['array', 'arrays', 'linked list', 'linked lists', 'arraylist', 'lists'],
        summary:
          'Two ways to line data up, each fast at exactly what the other is slow at — your first taste of every design being a trade-off.',
        resources: [
          { title: 'Open Data Structures, ch. 2: Array-Based Lists', url: `${ODS}/2_Array_Based_Lists.html`, kind: 'book' },
          { title: 'Open Data Structures, ch. 3: Linked Lists', url: `${ODS}/3_Linked_Lists.html`, kind: 'book' },
          { title: "CS50x Week 5: Data Structures (lecture) — Harvard", url: 'https://cs50.harvard.edu/x/weeks/5/', kind: 'video' },
          { title: 'Linked lists, step by step — VisuAlgo (NUS)', url: 'https://visualgo.net/en/list', kind: 'interactive' },
        ],
      },
      {
        id: 'dsa-binary-search',
        category: 'Searching and sorting',
        title: 'Binary search',
        level: 1,
        prerequisites: ['dsa-arrays-lists'],
        keywords: ['binary search', 'searching'],
        summary:
          'Find one item among a billion sorted items in about 30 guesses, just by halving the problem each time.',
        resources: [
          { title: 'Binary search — Khan Academy (with Dartmouth)', url: `${KHAN}/binary-search/a/binary-search`, kind: 'course' },
          { title: "Challenge: implement binary search — Khan Academy", url: `${KHAN}/binary-search/pc/challenge-binary-search`, kind: 'interactive' },
          { title: "CS50x Week 3: Algorithms (lecture) — Harvard", url: 'https://cs50.harvard.edu/x/weeks/3/', kind: 'video' },
          { title: 'MIT 6.006 Introduction to Algorithms', url: MIT_6006, kind: 'course' },
        ],
      },
      {
        id: 'dsa-recursion',
        category: 'Problem-solving techniques',
        title: 'Recursion',
        level: 1,
        prerequisites: ['dsa-complexity'],
        keywords: ['recursion', 'recursive', 'call stack'],
        summary:
          'A function that solves a problem by trusting a smaller copy of itself — the same self-similarity behind fractals and nested folders.',
        resources: [
          { title: 'Algorithms, ch. 1: Recursion — Jeff Erickson, Illinois', url: `${ERICKSON}/book/01-recursion.pdf`, kind: 'book' },
          { title: 'Recursive algorithms — Khan Academy (with Dartmouth)', url: `${KHAN}/recursive-algorithms/a/recursion`, kind: 'course' },
          { title: "Recursion trees, animated — VisuAlgo (NUS)", url: 'https://visualgo.net/en/recursion', kind: 'interactive' },
          { title: "CS50x Week 3: Algorithms (lecture) — Harvard", url: 'https://cs50.harvard.edu/x/weeks/3/', kind: 'video' },
        ],
      },
      {
        id: 'dsa-sorting',
        category: 'Searching and sorting',
        title: 'Sorting algorithms',
        level: 2,
        prerequisites: ['dsa-recursion', 'dsa-arrays-lists'],
        keywords: ['sort', 'sorting', 'mergesort', 'merge sort', 'quicksort', 'quick sort'],
        summary:
          'Merge sort and quicksort turn chaos into order by splitting the problem in half — watch them run and the n log n shape becomes something you can see.',
        resources: [
          { title: 'Algorithms, ch. 1 (mergesort & quicksort) — Jeff Erickson, Illinois', url: `${ERICKSON}/book/01-recursion.pdf`, kind: 'book' },
          { title: 'Sorting, animated — VisuAlgo (NUS)', url: 'https://visualgo.net/en/sorting', kind: 'interactive' },
          { title: "MIT 6.006 lecture videos", url: 'https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/video_galleries/lecture-videos/', kind: 'video' },
          { title: 'MIT 6.006 Introduction to Algorithms', url: MIT_6006, kind: 'course' },
        ],
      },
      {
        id: 'dsa-hashing',
        category: 'Data structures',
        title: 'Hash tables',
        level: 2,
        prerequisites: ['dsa-arrays-lists'],
        keywords: ['hash', 'hashing', 'hash table', 'hash tables', 'hashmap', 'hash map', 'dictionary', 'dictionaries'],
        summary:
          'Near-instant lookup no matter how much data you have, by turning each key into the address where it lives.',
        resources: [
          { title: 'Open Data Structures, ch. 5: Hash Tables', url: `${ODS}/5_Hash_Tables.html`, kind: 'book' },
          { title: 'Hashing (lecture notes) — Jeff Erickson, Illinois', url: `${ERICKSON}/notes/05-hashing.pdf`, kind: 'book' },
          { title: "CS50x Week 5: Data Structures (lecture) — Harvard", url: 'https://cs50.harvard.edu/x/weeks/5/', kind: 'video' },
          { title: 'Hash tables, animated — VisuAlgo (NUS)', url: 'https://visualgo.net/en/hashtable', kind: 'interactive' },
        ],
      },
      {
        id: 'dsa-trees',
        category: 'Data structures',
        title: 'Trees and binary search trees',
        level: 2,
        prerequisites: ['dsa-recursion', 'dsa-binary-search'],
        keywords: ['tree', 'trees', 'bst', 'binary search tree', 'binary search trees', 'binary tree', 'binary trees'],
        summary:
          'A tree is made of smaller trees, so recursion fits it perfectly — and keeping one sorted turns binary search into a living structure.',
        resources: [
          { title: 'Open Data Structures, ch. 6: Binary Trees', url: `${ODS}/6_Binary_Trees.html`, kind: 'book' },
          { title: 'Binary search trees, animated — VisuAlgo (NUS)', url: 'https://visualgo.net/en/bst', kind: 'interactive' },
          { title: "CS50x Week 5: Data Structures (lecture) — Harvard", url: 'https://cs50.harvard.edu/x/weeks/5/', kind: 'video' },
        ],
      },
      {
        id: 'dsa-graphs',
        category: 'Graph algorithms',
        title: 'Graphs and traversal',
        level: 3,
        prerequisites: ['dsa-trees'],
        keywords: ['graph', 'graphs', 'bfs', 'dfs', 'breadth-first', 'depth-first', 'traversal', 'social network', 'social networks'],
        summary:
          'Maps, social networks, and the web are all graphs — learn to walk one and a huge range of real problems become the same problem.',
        resources: [
          { title: 'Algorithms, ch. 5: Basic Graph Algorithms — Jeff Erickson, Illinois', url: `${ERICKSON}/book/05-graphs.pdf`, kind: 'book' },
          { title: 'Graph structures, animated — VisuAlgo (NUS)', url: 'https://visualgo.net/en/graphds', kind: 'interactive' },
          { title: "Breadth- and depth-first search, animated — VisuAlgo (NUS)", url: 'https://visualgo.net/en/dfsbfs', kind: 'interactive' },
          { title: "MIT 6.006 lecture videos", url: 'https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/video_galleries/lecture-videos/', kind: 'video' },
        ],
      },
      {
        id: 'dsa-shortest-paths',
        category: 'Graph algorithms',
        title: "Shortest paths: Dijkstra's algorithm",
        level: 3,
        prerequisites: ['dsa-graphs'],
        keywords: ['shortest path', 'shortest paths', 'dijkstra', 'routing', 'route planning', 'shortest route', 'route', 'routes', 'google maps', 'maps', 'navigation', 'pathfinding', 'gps'],
        summary:
          'The idea inside every route planner: grow outward from the start, always settling the closest unvisited place first.',
        resources: [
          { title: 'Algorithms, ch. 8: Shortest Paths — Jeff Erickson, Illinois', url: `${ERICKSON}/book/08-sssp.pdf`, kind: 'book' },
          { title: "Shortest paths, animated — VisuAlgo (NUS)", url: 'https://visualgo.net/en/sssp', kind: 'interactive' },
          { title: "MIT 6.006 lecture videos", url: 'https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/video_galleries/lecture-videos/', kind: 'video' },
          { title: 'MIT 6.006 Introduction to Algorithms', url: MIT_6006, kind: 'course' },
        ],
      },
      {
        id: 'dsa-dynamic-programming',
        category: 'Problem-solving techniques',
        title: 'Dynamic programming',
        level: 3,
        prerequisites: ['dsa-recursion'],
        keywords: ['dynamic programming', 'dp', 'memoization', 'memoize'],
        summary:
          'Remember the answers to smaller problems instead of re-solving them, and exponential-time recursion can collapse into something fast.',
        resources: [
          { title: 'Algorithms, ch. 3: Dynamic Programming — Jeff Erickson, Illinois', url: `${ERICKSON}/book/03-dynprog.pdf`, kind: 'book' },
          { title: "Watch memoization collapse a recursion tree — VisuAlgo (NUS)", url: 'https://visualgo.net/en/recursion', kind: 'interactive' },
          { title: 'MIT 6.006 Introduction to Algorithms', url: MIT_6006, kind: 'course' },
        ],
      },
      {
        id: 'dsa-theory',
        category: 'Limits of computation',
        title: 'Theory of computation: automata and NP',
        level: 3,
        prerequisites: ['dsa-discrete', 'dsa-graphs'],
        keywords: [
          'theory of computation', 'automata', 'finite automata', 'dfa', 'nfa', 'turing machine', 'turing machines',
          'computability', 'decidability', 'halting problem', 'np-complete', 'np-completeness', 'np complete',
          'np-hard', 'np hard', 'p vs np', 'complexity theory', 'models of computation', 'regular languages',
        ],
        summary:
          'Some problems no program can ever solve, and some only seem to need forever. Knowing which is which is one of the deepest ideas in CS.',
        resources: [
          { title: 'Models of Computation — Jeff Erickson, Illinois (lecture notes)', url: `${ERICKSON}/#models`, kind: 'book' },
          { title: 'Algorithms, ch. 12: NP-Hardness — Jeff Erickson, Illinois', url: `${ERICKSON}/book/12-nphard.pdf`, kind: 'book' },
          { title: 'P vs. NP and the Computational Complexity Zoo — hackerdashery', url: 'https://www.youtube.com/watch?v=YX40hbAHx3s', kind: 'video' },
          { title: 'Automaton Simulator: build and run finite automata', url: 'https://automatonsimulator.com/', kind: 'interactive' },
          { title: 'MIT 18.404J Theory of Computation (Michael Sipser)', url: 'https://ocw.mit.edu/courses/18-404j-theory-of-computation-fall-2020/', kind: 'course' },
        ],
      },
    ],
  },
  {
    id: 'web',
    title: 'Web Development',
    description: 'Build websites and web apps, from the first HTML page to a full project.',
    keywords: [
      'web', 'website', 'websites', 'web app', 'frontend', 'front-end', 'front end', 'backend', 'full stack',
      'fullstack', 'html', 'css', 'javascript', 'js', 'react', 'browser', 'site', 'portfolio',
      'internet', 'http', 'how the web works',
    ],
    topics: [
      {
        id: 'web-how-it-works',
        category: 'How the web works',
        title: 'How the web works (HTTP)',
        level: 1,
        prerequisites: [],
        keywords: ['http', 'how the web works', 'internet', 'servers', 'server', 'backend', 'requests'],
        summary:
          'Every page you have ever opened came from one simple conversation: a request and a response. Once you see it, the web stops being magic.',
        resources: [
          { title: 'An overview of HTTP — MDN Web Docs', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Overview', kind: 'article' },
          { title: "CS50x Week 8: HTML, CSS, JavaScript (lecture) — Harvard", url: 'https://cs50.harvard.edu/x/weeks/8/', kind: 'video' },
          { title: 'CS50x — Harvard University', url: 'https://cs50.harvard.edu/x/', kind: 'course' },
        ],
      },
      {
        id: 'web-html',
        category: 'Building pages',
        title: 'HTML: structuring content',
        level: 1,
        prerequisites: [],
        keywords: ['html', 'markup'],
        summary: 'The skeleton of every page — and the part that makes it readable to people, search engines, and screen readers.',
        resources: [
          { title: 'Structuring content with HTML — MDN Web Docs', url: 'https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Structuring_content', kind: 'course' },
          { title: "CS50 Web Week 0: HTML and CSS (lecture) — Harvard", url: 'https://cs50.harvard.edu/web/weeks/0/', kind: 'video' },
          { title: 'freeCodeCamp curriculum', url: 'https://www.freecodecamp.org/learn', kind: 'course' },
        ],
      },
      {
        id: 'web-css',
        category: 'Building pages',
        title: 'CSS: styling and layout',
        level: 1,
        prerequisites: ['web-html'],
        keywords: ['css', 'styling', 'layout', 'responsive', 'flexbox', 'grid'],
        summary: 'A handful of rules that cascade over the whole page — design that adapts itself to every screen size.',
        resources: [
          { title: 'CSS styling basics — MDN Web Docs', url: 'https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Styling_basics', kind: 'course' },
          { title: 'Learn CSS — web.dev (Google)', url: 'https://web.dev/learn/css', kind: 'course' },
          { title: "CS50 Web Week 0: HTML and CSS (lecture) — Harvard", url: 'https://cs50.harvard.edu/web/weeks/0/', kind: 'video' },
          { title: "Flexbox Froggy — a game for learning CSS flexbox", url: 'https://flexboxfroggy.com/', kind: 'interactive' },
          { title: "Grid Garden — a game for learning CSS grid", url: 'https://cssgridgarden.com/', kind: 'interactive' },
        ],
      },
      {
        id: 'web-javascript',
        category: 'Interactivity',
        title: 'JavaScript fundamentals',
        level: 2,
        prerequisites: ['web-html'],
        keywords: ['javascript', 'js'],
        summary: 'The language that lets a page think and respond — the step from documents to software.',
        resources: [
          { title: 'Dynamic scripting with JavaScript — MDN Web Docs', url: 'https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Scripting', kind: 'course' },
          { title: 'The Modern JavaScript Tutorial', url: 'https://javascript.info/', kind: 'book' },
          { title: "CS50 Web Week 5: JavaScript (lecture) — Harvard", url: 'https://cs50.harvard.edu/web/weeks/5/', kind: 'video' },
        ],
      },
      {
        id: 'web-accessibility',
        category: 'Building pages',
        title: 'Accessibility',
        level: 2,
        prerequisites: ['web-css'],
        keywords: ['accessibility', 'accessible', 'a11y', 'screen reader', 'screen readers'],
        summary: 'Building pages everyone can use, including people who navigate by keyboard or screen reader — and better pages for everyone else along the way.',
        resources: [
          { title: 'Learn Accessibility — web.dev (Google)', url: 'https://web.dev/learn/accessibility', kind: 'course' },
          { title: "Introduction to Web Accessibility — W3C WAI", url: 'https://www.w3.org/WAI/fundamentals/accessibility-intro/', kind: 'article' },
          { title: "Accessibility — MDN Web Docs", url: 'https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Accessibility', kind: 'article' },
        ],
      },
      {
        id: 'web-react',
        category: 'Interactivity',
        title: 'Components with React',
        level: 3,
        prerequisites: ['web-javascript', 'web-css'],
        keywords: ['react', 'components', 'component', 'single page app', 'spa'],
        summary: 'Describe what the screen should look like for any state, and let the library work out the changes — how most modern interfaces are built.',
        resources: [
          { title: 'Learn React — official React documentation', url: 'https://react.dev/learn', kind: 'course' },
          { title: "Build tic-tac-toe in the browser — official React tutorial", url: 'https://react.dev/learn/tutorial-tic-tac-toe', kind: 'interactive' },
          { title: "CS50 Web Week 6: User Interfaces (lecture) — Harvard", url: 'https://cs50.harvard.edu/web/weeks/6/', kind: 'video' },
        ],
      },
      {
        id: 'web-full-project',
        category: 'Shipping projects',
        title: 'Build a full project',
        level: 3,
        prerequisites: ['web-react', 'web-how-it-works'],
        keywords: ['full stack', 'fullstack', 'full project', 'portfolio', 'deploy', 'web app'],
        summary: 'Put every piece together into something real that you can share with a link.',
        resources: [
          { title: 'The Odin Project — full-stack curriculum', url: 'https://www.theodinproject.com/', kind: 'course' },
          { title: 'Your first website, start to finish — MDN Web Docs', url: 'https://developer.mozilla.org/en-US/docs/Learn_web_development/Getting_started/Your_first_website', kind: 'article' },
          { title: "CS50’s Web Programming with Python and JavaScript — Harvard", url: 'https://cs50.harvard.edu/web/', kind: 'course' },
        ],
      },
    ],
  },
  {
    id: 'ml',
    title: 'Machine Learning Foundations',
    description: 'How computers learn from data, from the math underneath to the ideas behind modern AI.',
    keywords: [
      'machine learning', 'ml', 'ai', 'artificial intelligence', 'deep learning', 'neural', 'neural network',
      'neural networks', 'data science', 'model', 'models', 'transformer', 'transformers', 'llm', 'gpt',
      'computer vision', 'nlp', 'regression', 'gradient descent', 'kaggle', 'classify', 'classifier',
      'classification', 'mnist', 'train a model',
    ],
    topics: [
      {
        id: 'ml-linear-algebra',
        category: 'The math underneath',
        title: 'Linear algebra intuition',
        level: 1,
        prerequisites: [],
        keywords: ['linear algebra', 'matrix', 'matrices', 'vector', 'vectors'],
        summary: 'Vectors and matrices as movements of space — the language every machine learning model is secretly written in.',
        resources: [
          { title: 'Mathematics for Machine Learning — Deisenroth, Faisal & Ong (Cambridge University Press, free)', url: 'https://mml-book.github.io/', kind: 'book' },
          { title: 'Essence of linear algebra — 3Blue1Brown', url: 'https://www.3blue1brown.com/?topic=linear-algebra', kind: 'video' },
          { title: "Immersive Linear Algebra — an interactive textbook", url: 'https://immersivemath.com/ila/index.html', kind: 'interactive' },
        ],
      },
      {
        id: 'ml-probability',
        category: 'The math underneath',
        title: 'Probability and statistics',
        level: 1,
        prerequisites: [],
        keywords: [
          'probability', 'statistics', 'stats', 'bayes', 'bayes theorem', 'random variable', 'random variables',
          'expected value', 'distributions',
        ],
        summary:
          'A model never knows the answer; it knows how likely each answer is. Probability is the language of that uncertainty.',
        resources: [
          { title: 'Introduction to Probability — Grinstead & Snell (Dartmouth, free)', url: 'https://math.dartmouth.edu/~prob/prob/prob.pdf', kind: 'book' },
          { title: 'Bayes theorem, the geometry of changing beliefs — 3Blue1Brown', url: 'https://www.youtube.com/watch?v=HZGCoVF3YvM', kind: 'video' },
          { title: 'Seeing Theory: probability, visualized — Brown University', url: 'https://seeing-theory.brown.edu/', kind: 'interactive' },
          { title: 'MIT 18.05 Introduction to Probability and Statistics', url: 'https://ocw.mit.edu/courses/18-05-introduction-to-probability-and-statistics-spring-2022/', kind: 'course' },
        ],
      },
      {
        id: 'ml-what-is-ml',
        category: 'Core ideas',
        title: 'What machine learning is',
        level: 1,
        prerequisites: [],
        keywords: ['what machine learning is', 'intro to machine learning', 'introduction to machine learning', 'basics of machine learning'],
        summary: 'Instead of writing the rules yourself, you let the computer find them in examples.',
        resources: [
          { title: 'Machine Learning Crash Course — Google', url: MLCC, kind: 'course' },
          { title: 'An Introduction to Statistical Learning — James, Witten, Hastie & Tibshirani (free)', url: ISLR, kind: 'book' },
        ],
      },
      {
        id: 'ml-regression',
        category: 'Core ideas',
        title: 'Linear regression',
        level: 1,
        prerequisites: ['ml-linear-algebra', 'ml-what-is-ml'],
        keywords: ['regression', 'linear regression', 'line of best fit'],
        summary: 'Fitting the best line through noisy data — the simplest model, and the seed every bigger one grows from.',
        resources: [
          { title: 'Linear regression — Google Machine Learning Crash Course', url: `${MLCC}/linear-regression`, kind: 'course' },
          { title: 'An Introduction to Statistical Learning, ch. 3 — James, Witten, Hastie & Tibshirani (free)', url: ISLR, kind: 'book' },
        ],
      },
      {
        id: 'ml-gradient-descent',
        category: 'Training models',
        title: 'Gradient descent',
        level: 2,
        prerequisites: ['ml-regression'],
        keywords: ['gradient descent', 'optimization', 'optimizer', 'optimizers', 'how models learn', 'training'],
        summary: 'Learning as walking downhill: take a small step in the direction that reduces error, and repeat.',
        resources: [
          { title: 'Gradient descent — Google Machine Learning Crash Course', url: `${MLCC}/linear-regression/gradient-descent`, kind: 'course' },
          { title: 'Adam: A Method for Stochastic Optimization (Kingma & Ba)', url: 'https://arxiv.org/abs/1412.6980', kind: 'paper' },
        ],
      },
      {
        id: 'ml-overfitting',
        category: 'Training models',
        title: 'Overfitting and generalization',
        level: 2,
        prerequisites: ['ml-regression'],
        keywords: ['overfitting', 'overfit', 'generalization', 'generalize', 'bias-variance'],
        summary: 'Why memorizing the examples is not the same as learning from them — the central tension of the whole field.',
        resources: [
          { title: 'Overfitting — Google Machine Learning Crash Course', url: `${MLCC}/overfitting`, kind: 'course' },
          { title: "TensorFlow Playground — train a network in your browser (Google)", url: 'https://playground.tensorflow.org/', kind: 'interactive' },
          { title: 'An Introduction to Statistical Learning, ch. 2 — James, Witten, Hastie & Tibshirani (free)', url: ISLR, kind: 'book' },
        ],
      },
      {
        id: 'ml-neural-networks',
        category: 'Neural networks',
        title: 'Neural networks',
        level: 2,
        prerequisites: ['ml-gradient-descent'],
        keywords: ['neural network', 'neural networks', 'neural net', 'neural nets', 'backpropagation', 'backprop'],
        summary: 'Layers of simple units that, trained together, can recognize handwriting — built from nothing more than the pieces you already know.',
        resources: [
          { title: 'Practical Deep Learning for Coders — fast.ai', url: 'https://course.fast.ai/', kind: 'course' },
          { title: 'Neural networks — 3Blue1Brown', url: 'https://www.3blue1brown.com/?topic=neural-networks', kind: 'video' },
          { title: "TensorFlow Playground — train a network in your browser (Google)", url: 'https://playground.tensorflow.org/', kind: 'interactive' },
          { title: "Neural networks — Google Machine Learning Crash Course", url: `${MLCC}/neural-networks`, kind: 'course' },
        ],
      },
      {
        id: 'ml-deep-learning',
        category: 'Neural networks',
        title: 'Deep networks',
        level: 3,
        prerequisites: ['ml-neural-networks', 'ml-overfitting'],
        keywords: ['deep learning', 'deep network', 'deep networks', 'cnn', 'cnns', 'convolutional', 'resnet', 'computer vision', 'image', 'images', 'image classification', 'handwritten', 'digits', 'mnist'],
        summary: 'Why stacking many layers works — and the small idea of skip connections that made networks hundreds of layers deep trainable.',
        resources: [
          { title: 'Deep Learning — Goodfellow, Bengio & Courville (MIT Press, free online)', url: 'https://www.deeplearningbook.org/', kind: 'book' },
          { title: 'Deep Residual Learning for Image Recognition (He et al.)', url: 'https://arxiv.org/abs/1512.03385', kind: 'paper' },
          { title: 'TensorFlow Playground — add layers and watch what a deeper network can learn (Google)', url: 'https://playground.tensorflow.org/', kind: 'interactive' },
        ],
      },
      {
        id: 'ml-transformers',
        category: 'Neural networks',
        title: 'Attention and transformers',
        level: 3,
        prerequisites: ['ml-deep-learning'],
        keywords: ['transformer', 'transformers', 'attention', 'llm', 'llms', 'language model', 'language models', 'gpt', 'nlp'],
        summary: 'The architecture behind today’s language models, introduced in a short, readable paper.',
        resources: [
          { title: 'Attention Is All You Need (Vaswani et al.)', url: 'https://arxiv.org/abs/1706.03762', kind: 'paper' },
          { title: "The Illustrated Transformer — Jay Alammar", url: 'https://jalammar.github.io/illustrated-transformer/', kind: 'article' },
          { title: "Transformer Explainer — interactive (Georgia Tech)", url: 'https://poloclub.github.io/transformer-explainer/', kind: 'interactive' },
        ],
      },
    ],
  },
  // After the first three, so a goal that ties between an older subject and a
  // newer one keeps going where it went before.
  ...ENGINEERING_SUBJECTS,
]
