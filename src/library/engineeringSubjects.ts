import type { Subject } from './subjects'

// Subjects added 2026-11-10 so that the goals software engineers and people in
// AI actually have land somewhere. Same rules as subjects.ts:
// free, formal sources, every link checked to load before it was added
// (re-check with `npm run check-links`), and more than one way into each topic.

const THINK_PYTHON = 'https://allendowney.github.io/ThinkPython'
const PY_DOCS = 'https://docs.python.org/3/tutorial'
const CS50P = 'https://cs50.harvard.edu/python'
const CS50_SQL = 'https://cs50.harvard.edu/sql'
const SQLBOLT = 'https://sqlbolt.com/lesson'
const PG_DOCS = 'https://www.postgresql.org/docs/current'
const OSTEP = 'https://pages.cs.wisc.edu/~remzi/OSTEP'
const DIVE = 'https://diveintosystems.org/book'
const NET_BOOK = 'https://book.systemsapproach.org'
const MISSING = 'https://missing.csail.mit.edu/2020'
const PRO_GIT = 'https://git-scm.com/book/en/v2'
const MIT_6031 = 'https://web.mit.edu/6.031/www/sp22'
const youtube = (id: string) => `https://www.youtube.com/watch?v=${id}`

export const ENGINEERING_SUBJECTS: Subject[] = [
  {
    id: 'python',
    title: 'Programming Fundamentals (Python)',
    description: 'Your first language, from variables to classes, through the ideas every other language shares.',
    keywords: [
      'python', 'learn to code', 'learn coding', 'learn programming', 'programming basics', 'intro to programming',
      'introduction to programming', 'first programming language', 'beginner programmer', 'cs50p', 'py4e',
    ],
    topics: [
      {
        id: 'py-first-programs',
        category: 'Getting started',
        title: 'Your first programs: values and variables',
        level: 1,
        prerequisites: [],
        keywords: ['variables', 'variable', 'expressions', 'print'],
        summary:
          'A program is a precise recipe a machine follows without complaint, and every one starts here: naming a value and doing something with it.',
        resources: [
          { title: 'Think Python, ch. 1: Programming as a way of thinking — Allen Downey', url: `${THINK_PYTHON}/chap01.html`, kind: 'book' },
          { title: 'An informal introduction to Python — Python docs', url: `${PY_DOCS}/introduction.html`, kind: 'article' },
          { title: 'CS50P Week 0: Functions, Variables (lecture) — Harvard', url: `${CS50P}/weeks/0/`, kind: 'video' },
          { title: 'Python Tutor: watch your code run line by line', url: 'https://pythontutor.com/visualize.html', kind: 'interactive' },
        ],
      },
      {
        id: 'py-control-flow',
        category: 'Getting started',
        title: 'Decisions and loops: if, for, while',
        level: 1,
        prerequisites: ['py-first-programs'],
        keywords: ['if statements', 'conditionals', 'loops', 'loop', 'for loop', 'for loops', 'while loop', 'iteration'],
        summary:
          'Two small ideas, choosing and repeating, are enough to express any computation at all.',
        resources: [
          { title: 'Think Python, ch. 5: Conditionals and Recursion — Allen Downey', url: `${THINK_PYTHON}/chap05.html`, kind: 'book' },
          { title: 'Think Python, ch. 7: Iteration and Search — Allen Downey', url: `${THINK_PYTHON}/chap07.html`, kind: 'book' },
          { title: 'CS50P Week 2: Loops (lecture) — Harvard', url: `${CS50P}/weeks/2/`, kind: 'video' },
          { title: 'CodingBat Python practice problems — Nick Parlante, Stanford', url: 'https://codingbat.com/python', kind: 'interactive' },
        ],
      },
      {
        id: 'py-functions',
        category: 'Building blocks',
        title: 'Functions: naming a piece of work',
        level: 1,
        prerequisites: ['py-first-programs'],
        keywords: ['functions', 'function', 'parameters', 'return values'],
        summary:
          'Give a piece of work a name and you can forget how it works and just use it — the habit that lets programs grow past a few lines.',
        resources: [
          { title: 'Think Python, ch. 3: Functions — Allen Downey', url: `${THINK_PYTHON}/chap03.html`, kind: 'book' },
          { title: 'Defining functions — Python docs', url: `${PY_DOCS}/controlflow.html`, kind: 'article' },
          { title: 'CS50P Week 1: Conditionals (lecture) — Harvard', url: `${CS50P}/weeks/1/`, kind: 'video' },
          { title: 'futurecoder: an interactive course from scratch', url: 'https://futurecoder.io/', kind: 'interactive' },
        ],
      },
      {
        id: 'py-collections',
        category: 'Building blocks',
        title: 'Lists and dictionaries',
        level: 2,
        prerequisites: ['py-control-flow', 'py-functions'],
        keywords: ['lists', 'list', 'dictionaries', 'dictionary', 'tuples', 'sets'],
        summary:
          'A list keeps things in order; a dictionary finds anything by name instantly. Most programs are these two, used well.',
        resources: [
          { title: 'Think Python, ch. 9: Lists — Allen Downey', url: `${THINK_PYTHON}/chap09.html`, kind: 'book' },
          { title: 'Think Python, ch. 10: Dictionaries — Allen Downey', url: `${THINK_PYTHON}/chap10.html`, kind: 'book' },
          { title: 'Data structures — Python docs', url: `${PY_DOCS}/datastructures.html`, kind: 'article' },
          { title: 'Learn Python: interactive exercises', url: 'https://www.learnpython.org/', kind: 'interactive' },
        ],
      },
      {
        id: 'py-strings-files',
        category: 'Working with data',
        title: 'Text and files',
        level: 2,
        prerequisites: ['py-collections'],
        keywords: ['strings', 'string', 'text', 'files', 'file', 'reading files', 'csv'],
        summary:
          'Most real data arrives as text in a file; reading it and taking it apart is where programs start being useful to you.',
        resources: [
          { title: 'Think Python, ch. 8: Strings and Regular Expressions — Allen Downey', url: `${THINK_PYTHON}/chap08.html`, kind: 'book' },
          { title: 'Input and output — Python docs', url: `${PY_DOCS}/inputoutput.html`, kind: 'article' },
          { title: 'CS50P Week 6: File I/O (lecture) — Harvard', url: `${CS50P}/weeks/6/`, kind: 'video' },
        ],
      },
      {
        id: 'py-errors',
        category: 'Working with data',
        title: 'Errors and exceptions',
        level: 2,
        prerequisites: ['py-functions'],
        keywords: ['errors', 'error', 'exceptions', 'exception', 'error handling', 'traceback'],
        summary:
          'An error message is the program telling you exactly what went wrong and where — learning to read one turns frustration into a clue.',
        resources: [
          { title: 'Errors and exceptions — Python docs', url: `${PY_DOCS}/errors.html`, kind: 'article' },
          { title: 'CS50P Week 3: Exceptions (lecture) — Harvard', url: `${CS50P}/weeks/3/`, kind: 'video' },
          { title: 'Python Tutor: see where a program goes wrong', url: 'https://pythontutor.com/', kind: 'interactive' },
        ],
      },
      {
        id: 'py-classes',
        category: 'Larger programs',
        title: 'Classes and objects',
        level: 3,
        prerequisites: ['py-collections'],
        keywords: ['classes', 'objects', 'object-oriented', 'object oriented', 'oop'],
        summary:
          'Bundle data with the actions that belong to it, and a program starts to read like a description of the things it models.',
        resources: [
          { title: 'Classes — Python docs', url: `${PY_DOCS}/classes.html`, kind: 'article' },
          { title: 'Think Python, ch. 14: Classes and Functions — Allen Downey', url: `${THINK_PYTHON}/chap14.html`, kind: 'book' },
          { title: 'CS50P Week 8: Object-Oriented Programming (lecture) — Harvard', url: `${CS50P}/weeks/8/`, kind: 'video' },
          { title: 'MIT 6.100L Introduction to CS and Programming Using Python', url: 'https://ocw.mit.edu/courses/6-100l-introduction-to-cs-and-programming-using-python-fall-2022/', kind: 'course' },
        ],
      },
      {
        id: 'py-libraries',
        category: 'Larger programs',
        title: 'Modules, libraries, and your first project',
        level: 3,
        prerequisites: ['py-strings-files', 'py-errors'],
        keywords: ['modules', 'module', 'libraries', 'library', 'packages', 'pip', 'automate', 'automation', 'project'],
        summary:
          'Thousands of people have already written code you can borrow; knowing how to find and use it is how small programs do big things.',
        resources: [
          { title: 'Modules — Python docs', url: `${PY_DOCS}/modules.html`, kind: 'article' },
          { title: 'CS50P Week 4: Libraries (lecture) — Harvard', url: `${CS50P}/weeks/4/`, kind: 'video' },
          { title: 'Automate the Boring Stuff with Python — Al Sweigart (free online)', url: 'https://automatetheboringstuff.com/', kind: 'book' },
          { title: "CS50's Introduction to Programming with Python — Harvard", url: `${CS50P}/`, kind: 'course' },
          { title: 'Python for Everybody — Charles Severance, Michigan', url: 'https://www.py4e.com/lessons', kind: 'course' },
        ],
      },
    ],
  },
  {
    id: 'databases',
    title: 'Databases & SQL',
    description: 'How apps store and find data reliably, and SQL, the language almost every one of them speaks.',
    keywords: [
      'database', 'databases', 'sql', 'postgres', 'postgresql', 'mysql', 'sqlite', 'relational', 'db', 'dbms',
      'data storage', 'cs50 sql',
    ],
    topics: [
      {
        id: 'db-relational',
        category: 'Foundations',
        title: 'Tables, rows, and keys',
        level: 1,
        prerequisites: [],
        keywords: ['tables', 'table', 'rows', 'relational model', 'relational database', 'primary key'],
        summary:
          'Almost every app you use keeps its data in plain tables, linked by keys — an idea from 1970 that still runs the world.',
        resources: [
          { title: 'Concepts — PostgreSQL docs', url: `${PG_DOCS}/tutorial-concepts.html`, kind: 'article' },
          { title: 'CS50 SQL Week 0: Querying (lecture) — Harvard', url: `${CS50_SQL}/weeks/0/`, kind: 'video' },
          { title: 'SQLBolt: introduction to SQL', url: 'https://sqlbolt.com/', kind: 'interactive' },
          { title: 'CMU 15-445 Intro to Database Systems — Andy Pavlo', url: 'https://15445.courses.cs.cmu.edu/fall2024/', kind: 'course' },
        ],
      },
      {
        id: 'db-select',
        category: 'Querying',
        title: 'Asking questions with SELECT',
        level: 1,
        prerequisites: ['db-relational'],
        keywords: ['select', 'queries', 'query', 'filtering', 'sorting rows', 'order by'],
        summary:
          'You describe the answer you want and the database works out how to find it — a different, freeing way to think about programs.',
        resources: [
          { title: 'SQLBolt Lesson 1: SELECT queries', url: `${SQLBOLT}/select_queries_introduction`, kind: 'interactive' },
          { title: 'SQLBolt Lesson 2: Queries with constraints', url: `${SQLBOLT}/select_queries_with_constraints`, kind: 'interactive' },
          { title: 'Querying a table — PostgreSQL docs', url: `${PG_DOCS}/tutorial-select.html`, kind: 'article' },
          { title: 'SQLZoo: SQL practice in the browser', url: 'https://sqlzoo.net/wiki/SQL_Tutorial', kind: 'interactive' },
        ],
      },
      {
        id: 'db-joins',
        category: 'Querying',
        title: 'Joining tables',
        level: 2,
        prerequisites: ['db-select'],
        keywords: ['join', 'joins', 'inner join', 'left join', 'foreign key', 'foreign keys'],
        summary:
          'Split data into small tables that never repeat themselves, then join them back together on demand.',
        resources: [
          { title: 'SQLBolt Lesson 6: Multi-table queries with JOINs', url: `${SQLBOLT}/select_queries_with_joins`, kind: 'interactive' },
          { title: 'Joins between tables — PostgreSQL docs', url: `${PG_DOCS}/tutorial-join.html`, kind: 'article' },
          { title: 'CS50 SQL Week 1: Relating (lecture) — Harvard', url: `${CS50_SQL}/weeks/1/`, kind: 'video' },
        ],
      },
      {
        id: 'db-aggregates',
        category: 'Querying',
        title: 'Summing up: GROUP BY and aggregates',
        level: 2,
        prerequisites: ['db-select'],
        keywords: ['group by', 'aggregate', 'aggregates', 'aggregation', 'count', 'sum', 'average'],
        summary:
          'Turn a million rows into the one number that answers a question: how many, how much, which is biggest.',
        resources: [
          { title: 'SQLBolt Lesson 10: Queries with aggregates', url: `${SQLBOLT}/select_queries_with_aggregates`, kind: 'interactive' },
          { title: 'Aggregate functions — PostgreSQL docs', url: `${PG_DOCS}/tutorial-agg.html`, kind: 'article' },
          { title: "CS50's Introduction to Databases with SQL — Harvard", url: `${CS50_SQL}/`, kind: 'course' },
        ],
      },
      {
        id: 'db-design',
        category: 'Designing databases',
        title: 'Designing tables: schemas and constraints',
        level: 2,
        prerequisites: ['db-joins'],
        keywords: ['schema', 'schemas', 'database design', 'design a database', 'designing databases', 'normalization', 'constraints', 'create table', 'data modeling'],
        summary:
          'A good design makes wrong data impossible to store, so whole kinds of bugs never happen.',
        resources: [
          { title: 'CS50 SQL Week 2: Designing (lecture) — Harvard', url: `${CS50_SQL}/weeks/2/`, kind: 'video' },
          { title: 'Constraints — PostgreSQL docs', url: `${PG_DOCS}/ddl-constraints.html`, kind: 'article' },
          { title: 'SQLBolt Lesson 16: Creating tables', url: `${SQLBOLT}/creating_tables`, kind: 'interactive' },
          { title: 'CS50 SQL Week 3: Writing (lecture) — Harvard', url: `${CS50_SQL}/weeks/3/`, kind: 'video' },
        ],
      },
      {
        id: 'db-indexes',
        category: 'Performance & reliability',
        title: 'Indexes: making queries fast',
        level: 3,
        prerequisites: ['db-design'],
        keywords: ['index', 'indexes', 'indexing', 'query performance', 'slow queries', 'optimization'],
        summary:
          'The same trick as a book’s index — a sorted shortcut — can turn a query from minutes into milliseconds.',
        resources: [
          { title: 'Use The Index, Luke: anatomy of an index — Markus Winand', url: 'https://use-the-index-luke.com/sql/anatomy', kind: 'book' },
          { title: 'Indexes — PostgreSQL docs', url: `${PG_DOCS}/indexes-intro.html`, kind: 'article' },
          { title: 'CS50 SQL Week 5: Optimizing (lecture) — Harvard', url: `${CS50_SQL}/weeks/5/`, kind: 'video' },
          { title: 'CMU 15-445 lectures and notes — Andy Pavlo', url: 'https://15445.courses.cs.cmu.edu/fall2024/schedule.html', kind: 'course' },
        ],
      },
      {
        id: 'db-transactions',
        category: 'Performance & reliability',
        title: 'Transactions: all or nothing',
        level: 3,
        prerequisites: ['db-design'],
        keywords: ['transactions', 'transaction', 'acid', 'concurrency control', 'rollback'],
        summary:
          'Either every step of a bank transfer happens or none does — how a database stays correct even when the power goes out.',
        resources: [
          { title: 'Transactions — PostgreSQL docs', url: `${PG_DOCS}/tutorial-transactions.html`, kind: 'article' },
          { title: 'SQLite is transactional — SQLite docs', url: 'https://www.sqlite.org/transactional.html', kind: 'article' },
          { title: 'CS50 SQL Week 5: Optimizing, incl. transactions (lecture) — Harvard', url: `${CS50_SQL}/weeks/5/`, kind: 'video' },
        ],
      },
    ],
  },
  {
    id: 'systems',
    title: 'Computer Systems',
    description: 'What happens below your code: hardware, memory, and the operating system that shares them.',
    keywords: [
      'operating system', 'operating systems', 'os', 'computer architecture', 'computer systems', 'systems programming',
      'low level', 'low-level', 'hardware', 'cpu', 'cpus', 'processor', 'kernel', 'how computers work',
      'assembly', 'nand2tetris', 'ostep',
    ],
    topics: [
      {
        id: 'sys-binary',
        category: 'How hardware works',
        title: 'Bits, bytes, and binary',
        level: 1,
        prerequisites: [],
        keywords: ['binary', 'bits', 'bytes', 'hexadecimal', 'twos complement', 'number representation'],
        summary:
          'Everything a computer holds — numbers, text, photos, this sentence — is a pattern of ones and zeros, and the patterns are surprisingly clever.',
        resources: [
          { title: 'Dive into Systems, ch. 4: Binary and Data Representation', url: `${DIVE}/C4-Binary/index.html`, kind: 'book' },
          { title: 'Early Computing: Crash Course Computer Science #1', url: youtube('O5nskjZ_GoI'), kind: 'video' },
          { title: 'Cornell CS 3410 Computer System Organization', url: 'https://www.cs.cornell.edu/courses/cs3410/2024fa/', kind: 'course' },
        ],
      },
      {
        id: 'sys-gates',
        category: 'How hardware works',
        title: 'Logic gates: computing with switches',
        level: 1,
        prerequisites: ['sys-binary'],
        keywords: ['logic gates', 'gates', 'circuits', 'boolean logic', 'transistors', 'digital logic'],
        summary:
          'Wire simple on/off switches together the right way and they can add, compare, and remember — the whole computer is built from this.',
        resources: [
          { title: 'Boolean Logic & Logic Gates: Crash Course Computer Science #3', url: youtube('gI-qXk7XojA'), kind: 'video' },
          { title: 'NandGame: build a computer from a single gate', url: 'https://nandgame.com/', kind: 'interactive' },
          { title: 'Logic.ly: logic gate simulator', url: 'https://logic.ly/demo/', kind: 'interactive' },
          { title: 'Nand2Tetris: from NAND gates to a working computer', url: 'https://www.nand2tetris.org/course', kind: 'course' },
        ],
      },
      {
        id: 'sys-cpu',
        category: 'How hardware works',
        title: 'How a CPU runs a program',
        level: 2,
        prerequisites: ['sys-gates'],
        keywords: ['instructions', 'machine code', 'alu', 'fetch execute', 'instruction set'],
        summary:
          'Billions of times a second: fetch an instruction, do it, move on. Every program you have ever run is this loop.',
        resources: [
          { title: 'The Central Processing Unit: Crash Course Computer Science #7', url: youtube('FZGugFqdr60'), kind: 'video' },
          { title: 'How Computers Calculate — the ALU: Crash Course Computer Science #5', url: youtube('1I5ZMmrOfnA'), kind: 'video' },
          { title: 'Dive into Systems, ch. 5: What von Neumann Knew — Computer Architecture', url: `${DIVE}/C5-Arch/index.html`, kind: 'book' },
          { title: 'CPUlator: step through instructions in a simulated CPU', url: 'https://cpulator.01xz.net/', kind: 'interactive' },
          { title: 'MIT 6.004 Computation Structures', url: 'https://ocw.mit.edu/courses/6-004-computation-structures-spring-2017/', kind: 'course' },
        ],
      },
      {
        id: 'sys-memory',
        category: 'Memory',
        title: 'Memory and caches',
        level: 2,
        prerequisites: ['sys-cpu'],
        keywords: ['memory', 'ram', 'cache', 'caches', 'caching', 'memory hierarchy', 'registers'],
        summary:
          'Fast memory is small and big memory is slow; caches hide the gap by guessing what you’ll need next, and they guess well.',
        resources: [
          { title: 'Registers and RAM: Crash Course Computer Science #6', url: youtube('fpnE6UAfbtU'), kind: 'video' },
          { title: 'Memory & Storage: Crash Course Computer Science #19', url: youtube('TQCr9RV7twk'), kind: 'video' },
          { title: 'Dive into Systems, ch. 11: Storage and the Memory Hierarchy', url: `${DIVE}/C11-MemHierarchy/index.html`, kind: 'book' },
        ],
      },
      {
        id: 'sys-c',
        category: 'Programming close to the machine',
        title: 'C and pointers',
        level: 2,
        prerequisites: ['sys-binary'],
        keywords: ['c programming', 'c language', 'pointers', 'pointer', 'malloc', 'memory management'],
        summary:
          'In C you hold memory addresses in your hands. It’s how operating systems are written, and it shows what other languages do for you.',
        resources: [
          { title: 'Dive into Systems, ch. 2: A Deeper Dive into C Programming', url: `${DIVE}/C2-C_depth/index.html`, kind: 'book' },
          { title: 'Python Tutor: visualize C memory and pointers', url: 'https://pythontutor.com/visualize.html', kind: 'interactive' },
          { title: 'Berkeley CS 61C Great Ideas in Computer Architecture', url: 'https://cs61c.org/', kind: 'course' },
        ],
      },
      {
        id: 'sys-compilers',
        category: 'Programming close to the machine',
        title: 'Compilers and interpreters',
        level: 3,
        prerequisites: ['sys-c', 'sys-cpu'],
        keywords: [
          'compiler', 'compilers', 'compiling', 'interpreter', 'interpreters', 'parser', 'parsers', 'parsing',
          'lexer', 'lexing', 'code generation',
        ],
        summary:
          'A compiler is a program that reads programs: it turns words a person wrote into instructions a chip can run.',
        resources: [
          { title: 'Crafting Interpreters — Robert Nystrom (free online)', url: 'https://craftinginterpreters.com/', kind: 'book' },
          { title: 'The First Programming Languages: Crash Course Computer Science #11', url: youtube('RU1u-js7db8'), kind: 'video' },
          { title: 'Compiler Explorer: see the machine code your code becomes', url: 'https://godbolt.org/', kind: 'interactive' },
          { title: 'Stanford CS143 Compilers', url: 'https://web.stanford.edu/class/cs143/', kind: 'course' },
          { title: 'MIT 6.035 Computer Language Engineering', url: 'https://ocw.mit.edu/courses/6-035-computer-language-engineering-spring-2010/', kind: 'course' },
        ],
      },
      {
        id: 'sys-processes',
        category: 'Operating systems',
        title: 'Processes: one computer, many programs',
        level: 2,
        prerequisites: ['sys-cpu'],
        keywords: ['process', 'processes', 'scheduling', 'scheduler', 'context switch', 'system calls'],
        summary:
          'One CPU, dozens of programs, each believing it has the machine to itself — the operating system’s first great illusion.',
        resources: [
          { title: 'Operating Systems: Three Easy Pieces — The Process', url: `${OSTEP}/cpu-intro.pdf`, kind: 'book' },
          { title: 'Operating Systems: Three Easy Pieces — Limited Direct Execution', url: `${OSTEP}/cpu-mechanisms.pdf`, kind: 'book' },
          { title: 'Operating Systems: Crash Course Computer Science #18', url: youtube('26QPDBe-NB8'), kind: 'video' },
          { title: 'Operating Systems: Three Easy Pieces — simulators to run yourself', url: `${OSTEP}/Homework/homework.html`, kind: 'interactive' },
        ],
      },
      {
        id: 'sys-virtual-memory',
        category: 'Operating systems',
        title: 'Virtual memory',
        level: 3,
        prerequisites: ['sys-memory', 'sys-processes'],
        keywords: ['virtual memory', 'paging', 'address space', 'page tables'],
        summary:
          'Every program gets its own private, enormous memory — a carefully kept lie that also keeps programs from wrecking each other.',
        resources: [
          { title: 'Operating Systems: Three Easy Pieces — Address Spaces', url: `${OSTEP}/vm-intro.pdf`, kind: 'book' },
          { title: 'Operating Systems: Three Easy Pieces — Paging', url: `${OSTEP}/vm-paging.pdf`, kind: 'book' },
          { title: 'MIT 6.1810 Operating System Engineering', url: 'https://ocw.mit.edu/courses/6-1810-operating-system-engineering-fall-2023/', kind: 'course' },
        ],
      },
      {
        id: 'sys-concurrency',
        category: 'Operating systems',
        title: 'Threads and concurrency',
        level: 3,
        prerequisites: ['sys-processes'],
        keywords: ['threads', 'thread', 'threading', 'concurrency', 'multithreading', 'locks', 'race condition', 'race conditions'],
        summary:
          'Doing many things at once is easy to start and hard to get right; locks are how two workers avoid trampling each other.',
        resources: [
          { title: 'Operating Systems: Three Easy Pieces — Concurrency: An Introduction', url: `${OSTEP}/threads-intro.pdf`, kind: 'book' },
          { title: 'Operating Systems: Three Easy Pieces — Locks', url: `${OSTEP}/threads-locks.pdf`, kind: 'book' },
          { title: 'Dive into Systems, ch. 14: Leveraging Shared Memory in the Multicore Era', url: `${DIVE}/C14-SharedMemory/index.html`, kind: 'book' },
          { title: 'MIT 6.1810 labs and lectures (Fall 2023)', url: 'https://pdos.csail.mit.edu/6.828/2023/', kind: 'course' },
        ],
      },
      {
        id: 'sys-files',
        category: 'Operating systems',
        title: 'File systems',
        level: 3,
        prerequisites: ['sys-processes'],
        keywords: ['file system', 'file systems', 'filesystem', 'disk', 'storage'],
        summary:
          'A disk is just numbered blocks; the file system turns them into folders and names that survive a crash.',
        resources: [
          { title: 'Operating Systems: Three Easy Pieces — Files and Directories', url: `${OSTEP}/file-intro.pdf`, kind: 'book' },
          { title: 'Files & File Systems: Crash Course Computer Science #20', url: youtube('KN8YgJnShPM'), kind: 'video' },
          { title: 'Dive into Systems, ch. 13: The Operating System', url: `${DIVE}/C13-OS/index.html`, kind: 'book' },
        ],
      },
      {
        id: 'sys-distributed',
        category: 'Beyond one machine',
        title: 'Distributed systems',
        level: 3,
        prerequisites: ['sys-concurrency'],
        keywords: [
          'distributed systems', 'distributed system', 'distributed computing', 'consensus', 'raft', 'paxos',
          'replication', 'mapreduce', 'system design', 'fault tolerance', 'scalability',
        ],
        summary:
          'Many computers acting as one, even while some of them fail. It is how every large website, bank, and cloud stays up.',
        resources: [
          { title: 'Distributed Systems lecture notes — Martin Kleppmann, Cambridge (free)', url: 'https://www.cl.cam.ac.uk/teaching/2122/ConcDisSys/dist-sys-notes.pdf', kind: 'book' },
          { title: 'Distributed Systems 1.1: Introduction — Martin Kleppmann', url: youtube('UEAMfLPZZhE'), kind: 'video' },
          { title: 'The Secret Lives of Data: Raft consensus, animated', url: 'https://thesecretlivesofdata.com/raft/', kind: 'interactive' },
          { title: 'The System Design Primer — Donne Martin', url: 'https://github.com/donnemartin/system-design-primer', kind: 'article' },
          { title: 'MIT 6.5840 Distributed Systems', url: 'https://pdos.csail.mit.edu/6.824/', kind: 'course' },
        ],
      },
    ],
  },
  {
    id: 'networks-security',
    title: 'Networks & Security',
    description: 'How computers talk across the world, and how to keep those conversations safe.',
    keywords: [
      'network', 'networks', 'networking', 'computer networks', 'security', 'cybersecurity', 'cyber security',
      'infosec', 'hacking', 'ethical hacking', 'ctf', 'capture the flag', 'pentest', 'pentesting',
      'penetration testing', 'cryptography', 'encryption', 'tcp', 'dns', 'sql injection', 'xss', 'owasp',
    ],
    topics: [
      {
        id: 'net-layers',
        category: 'How networks work',
        title: 'How the internet is built: layers and packets',
        level: 1,
        prerequisites: [],
        keywords: ['packets', 'packet', 'layers', 'osi', 'protocols', 'how the internet works'],
        summary:
          'Messages are chopped into packets that find their own way across the planet, and each layer only trusts the one below it.',
        resources: [
          { title: 'Computer Networks: A Systems Approach, ch. 1: Foundation', url: `${NET_BOOK}/foundation.html`, kind: 'book' },
          { title: 'Computer Networks: Crash Course Computer Science #28', url: youtube('3QhU9jd03a0'), kind: 'video' },
          { title: 'The Internet: Crash Course Computer Science #29', url: youtube('AEaKrq3SpW8'), kind: 'video' },
          { title: 'Computer Networking: A Top-Down Approach, video lectures — Kurose & Ross', url: 'https://gaia.cs.umass.edu/kurose_ross/online_lectures.htm', kind: 'video' },
        ],
      },
      {
        id: 'net-ip',
        category: 'How networks work',
        title: 'IP addresses and routing',
        level: 2,
        prerequisites: ['net-layers'],
        keywords: ['ip address', 'ip addresses', 'routing', 'routers', 'router', 'subnet', 'ipv6'],
        summary:
          'Every device gets an address, and thousands of routers each make one small local choice that adds up to a global path.',
        resources: [
          { title: 'Computer Networks: A Systems Approach, ch. 3: Internetworking', url: `${NET_BOOK}/internetworking.html`, kind: 'book' },
          { title: 'Interactive networking problems — Kurose & Ross', url: 'https://gaia.cs.umass.edu/kurose_ross/interactive/', kind: 'interactive' },
          { title: 'MIT 6.829 Computer Networks', url: 'https://ocw.mit.edu/courses/6-829-computer-networks-fall-2002/', kind: 'course' },
        ],
      },
      {
        id: 'net-tcp',
        category: 'How networks work',
        title: 'TCP and UDP: reliable or fast',
        level: 2,
        prerequisites: ['net-layers'],
        keywords: ['tcp', 'udp', 'transport layer', 'handshake', 'congestion control'],
        summary:
          'The network loses and scrambles packets all the time; TCP builds a perfectly reliable stream on top of that chaos.',
        resources: [
          { title: 'Computer Networks: A Systems Approach, ch. 5: End-to-End Protocols', url: `${NET_BOOK}/e2e.html`, kind: 'book' },
          { title: 'Interactive transport-layer problems — Kurose & Ross', url: 'https://gaia.cs.umass.edu/kurose_ross/interactive/', kind: 'interactive' },
          { title: 'Computer Networking video lectures — Kurose & Ross', url: 'https://gaia.cs.umass.edu/kurose_ross/online_lectures.htm', kind: 'video' },
        ],
      },
      {
        id: 'net-web-protocols',
        category: 'The web’s protocols',
        title: 'DNS, HTTP, and how a page loads',
        level: 2,
        prerequisites: ['net-tcp'],
        keywords: ['dns', 'domain names', 'domain name', 'http', 'https', 'web requests'],
        summary:
          'Typing a web address sets off a lookup, a handshake, and a request — a chain of small, readable conversations you can watch.',
        resources: [
          { title: 'An overview of HTTP — MDN Web Docs', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Overview', kind: 'article' },
          { title: 'Computer Networks: A Systems Approach, ch. 9: Applications', url: `${NET_BOOK}/applications.html`, kind: 'book' },
          { title: 'The World Wide Web: Crash Course Computer Science #30', url: youtube('guvsH5OFizE'), kind: 'video' },
          { title: 'Mess With DNS: make real DNS records and watch them — Julia Evans', url: 'https://messwithdns.net/', kind: 'interactive' },
        ],
      },
      {
        id: 'net-sockets',
        category: 'The web’s protocols',
        title: 'Socket programming',
        level: 3,
        prerequisites: ['net-tcp'],
        keywords: ['sockets', 'socket', 'socket programming', 'network programming'],
        summary:
          'A socket is a phone line between two programs; with a few calls, your code can talk to any machine on Earth.',
        resources: [
          { title: "Beej's Guide to Network Programming — Brian Hall", url: 'https://beej.us/guide/bgnet/html/', kind: 'book' },
          { title: 'Wireshark User’s Guide: watch real packets', url: 'https://www.wireshark.org/docs/wsug_html_chunked/', kind: 'article' },
          { title: 'MIT 6.829 Computer Networks', url: 'https://ocw.mit.edu/courses/6-829-computer-networks-fall-2002/', kind: 'course' },
        ],
      },
      {
        id: 'sec-mindset',
        category: 'Security',
        title: 'Thinking like an attacker',
        level: 1,
        prerequisites: [],
        keywords: ['threat model', 'threats', 'attacks', 'attackers', 'vulnerabilities', 'hackers'],
        summary:
          'Security starts by asking what someone could do that you never intended — then making sure they can’t.',
        resources: [
          { title: 'Cybersecurity: Crash Course Computer Science #31', url: youtube('bPVaOlJ6ln0'), kind: 'video' },
          { title: 'OverTheWire Bandit: learn by breaking in, level by level', url: 'https://overthewire.org/wargames/bandit/', kind: 'interactive' },
          { title: 'MIT 6.858 Computer Systems Security', url: 'https://ocw.mit.edu/courses/6-858-computer-systems-security-fall-2014/', kind: 'course' },
        ],
      },
      {
        id: 'sec-web',
        category: 'Security',
        title: 'Web attacks: injection and XSS',
        level: 2,
        prerequisites: ['sec-mindset', 'net-web-protocols'],
        keywords: ['sql injection', 'injection', 'xss', 'cross-site scripting', 'owasp', 'web security'],
        summary:
          'Most attacks on websites come down to one mistake: treating text from a stranger as if it were your own code.',
        resources: [
          { title: 'OWASP Top 10: the most critical web risks', url: 'https://top10.owasp.org/', kind: 'article' },
          { title: 'SQL injection, with hands-on labs — PortSwigger Web Security Academy', url: 'https://portswigger.net/web-security/sql-injection', kind: 'interactive' },
          { title: 'Cross-site scripting, with hands-on labs — PortSwigger Web Security Academy', url: 'https://portswigger.net/web-security/cross-site-scripting', kind: 'interactive' },
          { title: 'Preventing SQL injection — OWASP Cheat Sheet', url: 'https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html', kind: 'article' },
          { title: 'Stanford CS 253 Web Security', url: 'https://web.stanford.edu/class/cs253/', kind: 'course' },
        ],
      },
      {
        id: 'sec-crypto',
        category: 'Security',
        title: 'Cryptography: secrets in public',
        level: 2,
        prerequisites: ['sec-mindset'],
        keywords: ['cryptography', 'encryption', 'public key', 'public-key', 'rsa', 'aes', 'ciphers'],
        summary:
          'Two strangers can agree on a secret while everyone listens in — one of the most beautiful results in all of CS.',
        resources: [
          { title: 'Cryptography: Crash Course Computer Science #33', url: youtube('jhXCTbFnK8o'), kind: 'video' },
          { title: 'Computer Networks: A Systems Approach, ch. 8: Network Security', url: `${NET_BOOK}/security.html`, kind: 'book' },
          { title: 'A Graduate Course in Applied Cryptography — Boneh & Shoup', url: 'https://toc.cryptobook.us/', kind: 'book' },
          { title: 'The Cryptopals crypto challenges', url: 'https://cryptopals.com/', kind: 'interactive' },
        ],
      },
      {
        id: 'sec-auth',
        category: 'Security',
        title: 'Passwords and authentication',
        level: 2,
        prerequisites: ['sec-crypto'],
        keywords: ['passwords', 'password', 'authentication', 'login', '2fa', 'two-factor'],
        summary:
          'A site should never know your password — only enough to check it. How that works is a small, satisfying puzzle.',
        resources: [
          { title: 'Password storage — OWASP Cheat Sheet', url: 'https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html', kind: 'article' },
          { title: 'NIST SP 800-63B: Authentication guidelines', url: 'https://pages.nist.gov/800-63-4/sp800-63b.html', kind: 'paper' },
          { title: 'Web Security Academy: free hands-on training — PortSwigger', url: 'https://portswigger.net/web-security', kind: 'interactive' },
        ],
      },
    ],
  },
  {
    id: 'swe',
    title: 'Software Engineering Practice',
    description: 'The tools and habits of working engineers: the command line, git, testing, debugging, and code review.',
    keywords: [
      'software engineering', 'software engineer', 'swe', 'git', 'github', 'command line', 'terminal', 'shell',
      'testing', 'unit tests', 'debugging', 'code review', 'clean code', 'design patterns', 'version control',
      'refactoring', 'best practices', 'open source', 'pull request', 'pull requests', 'missing semester',
    ],
    topics: [
      {
        id: 'swe-shell',
        category: 'Tools',
        title: 'The command line',
        level: 1,
        prerequisites: [],
        keywords: ['command line', 'terminal', 'shell', 'bash', 'linux', 'unix', 'command-line'],
        summary:
          'Small commands that each do one thing, chained together, can do in one line what would take an afternoon of clicking.',
        resources: [
          { title: 'Missing Semester: Course Overview + The Shell (lecture + notes) — MIT', url: `${MISSING}/course-shell/`, kind: 'video' },
          { title: 'The Unix Shell — Software Carpentry', url: 'https://swcarpentry.github.io/shell-novice/', kind: 'course' },
          { title: 'OverTheWire Bandit: learn the shell by playing', url: 'https://overthewire.org/wargames/bandit/bandit0.html', kind: 'interactive' },
          { title: 'explainshell: see what every part of a command does', url: 'https://explainshell.com/', kind: 'interactive' },
        ],
      },
      {
        id: 'swe-git',
        category: 'Tools',
        title: 'Git: your work’s history',
        level: 1,
        prerequisites: ['swe-shell'],
        keywords: ['git', 'version control', 'commits', 'commit'],
        summary:
          'Never lose work again: git remembers every version, so trying something risky costs nothing.',
        resources: [
          { title: 'Pro Git, 1.3: What is Git? — Chacon & Straub', url: `${PRO_GIT}/Getting-Started-What-is-Git%3F`, kind: 'book' },
          { title: 'Pro Git, 2.2: Recording changes — Chacon & Straub', url: `${PRO_GIT}/Git-Basics-Recording-Changes-to-the-Repository`, kind: 'book' },
          { title: 'Missing Semester: Version Control (lecture + notes) — MIT', url: `${MISSING}/version-control/`, kind: 'video' },
          { title: 'Version Control with Git — Software Carpentry', url: 'https://swcarpentry.github.io/git-novice/', kind: 'course' },
        ],
      },
      {
        id: 'swe-collab',
        category: 'Working with others',
        title: 'Branches, GitHub, and pull requests',
        level: 2,
        prerequisites: ['swe-git'],
        keywords: ['github', 'branches', 'branch', 'branching', 'pull request', 'pull requests', 'merge', 'merge conflicts', 'open source'],
        summary:
          'Branches let a whole team work on the same code at once without stepping on each other, then merge it all back together.',
        resources: [
          { title: 'Pro Git, 3.1: Branches in a nutshell — Chacon & Straub', url: `${PRO_GIT}/Git-Branching-Branches-in-a-Nutshell`, kind: 'book' },
          { title: 'Learn Git Branching: an interactive visual tutorial', url: 'https://learngitbranching.js.org/', kind: 'interactive' },
          { title: 'About pull requests — GitHub Docs', url: 'https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/proposing-changes-to-your-work-with-pull-requests/about-pull-requests', kind: 'article' },
          { title: 'Pro Git, 6.2: Contributing to a project — Chacon & Straub', url: `${PRO_GIT}/GitHub-Contributing-to-a-Project`, kind: 'book' },
        ],
      },
      {
        id: 'swe-testing',
        category: 'Writing reliable code',
        title: 'Testing',
        level: 2,
        prerequisites: ['swe-git'],
        keywords: ['testing', 'tests', 'test', 'unit tests', 'unit testing', 'pytest', 'test-driven'],
        summary:
          'A test is a promise your code keeps checking for you, so you can change things boldly and know when you’ve broken something.',
        resources: [
          { title: 'MIT 6.031 Reading 3: Testing', url: `${MIT_6031}/classes/03-testing/`, kind: 'article' },
          { title: 'CS50P Week 5: Unit Tests (lecture) — Harvard', url: `${CS50P}/weeks/5/`, kind: 'video' },
          { title: 'Get started with pytest — pytest docs', url: 'https://docs.pytest.org/en/stable/getting-started.html', kind: 'article' },
          { title: 'MIT 6.005 Software Construction', url: 'https://ocw.mit.edu/courses/6-005-software-construction-spring-2016/', kind: 'course' },
        ],
      },
      {
        id: 'swe-debugging',
        category: 'Writing reliable code',
        title: 'Debugging systematically',
        level: 2,
        prerequisites: ['swe-shell'],
        keywords: ['debugging', 'debug', 'debugger', 'bugs', 'bug', 'profiling'],
        summary:
          'Debugging is the scientific method in miniature: guess, test the guess, narrow it down — instead of changing things until it works.',
        resources: [
          { title: 'MIT 6.031 Reading 13: Debugging', url: `${MIT_6031}/classes/13-debugging/`, kind: 'article' },
          { title: 'Missing Semester: Debugging and Profiling (lecture + notes) — MIT', url: `${MISSING}/debugging-profiling/`, kind: 'video' },
          { title: 'Python Tutor: step through a program to find the bug', url: 'https://pythontutor.com/', kind: 'interactive' },
        ],
      },
      {
        id: 'swe-code-review',
        category: 'Working with others',
        title: 'Code review and readable code',
        level: 2,
        prerequisites: ['swe-collab'],
        keywords: ['code review', 'code reviews', 'clean code', 'readable code', 'code quality', 'style guide'],
        summary:
          'Code is read far more often than it’s written; review is how a team keeps it readable and teaches each other along the way.',
        resources: [
          { title: 'How to do a code review — Google Engineering Practices', url: 'https://google.github.io/eng-practices/review/', kind: 'article' },
          { title: 'MIT 6.031 Reading 4: Code Review', url: `${MIT_6031}/classes/04-code-review/`, kind: 'article' },
          { title: 'Software Engineering at Google, ch. 9: Code Review', url: 'https://abseil.io/resources/swe-book/html/ch09.html', kind: 'book' },
          { title: 'MIT 6.031 Software Construction', url: `${MIT_6031}/`, kind: 'course' },
        ],
      },
      {
        id: 'swe-design',
        category: 'Writing reliable code',
        title: 'Design patterns and refactoring',
        level: 3,
        prerequisites: ['swe-testing'],
        keywords: ['design patterns', 'design pattern', 'refactoring', 'refactor', 'software design', 'software architecture'],
        summary:
          'Some problems come up again and again; design patterns are named, proven shapes for solving them.',
        resources: [
          { title: 'Design patterns, explained with examples — Refactoring.Guru', url: 'https://refactoring.guru/design-patterns', kind: 'article' },
          { title: 'Refactoring: improving code without changing what it does — Refactoring.Guru', url: 'https://refactoring.guru/refactoring', kind: 'article' },
          { title: 'MIT 6.005 Software Construction', url: 'https://ocw.mit.edu/courses/6-005-software-construction-spring-2016/', kind: 'course' },
        ],
      },
      {
        id: 'swe-at-scale',
        category: 'Working with others',
        title: 'Engineering at scale',
        level: 3,
        prerequisites: ['swe-code-review', 'swe-testing'],
        keywords: ['at scale', 'large codebases', 'large codebase', 'engineering culture', 'big tech'],
        summary:
          'Programming is what one person does; software engineering is programming that many people keep working for years.',
        resources: [
          { title: 'Software Engineering at Google — Winters, Manshreck & Wright (free online)', url: 'https://abseil.io/resources/swe-book', kind: 'book' },
          { title: 'Software Engineering at Google, ch. 11: Testing Overview', url: 'https://abseil.io/resources/swe-book/html/ch11.html', kind: 'book' },
          { title: 'The Missing Semester of Your CS Education — MIT', url: 'https://missing.csail.mit.edu/', kind: 'course' },
        ],
      },
    ],
  },
]
