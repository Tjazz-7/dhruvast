// The feed's library: real educational videos, each checked to exist and allow
// embedding (`npm run check-links`). Like the topic library, it's hand-picked,
// so the feed can only ever show educational content.

export type FeedTopic =
  | 'ai'
  | 'cs'
  | 'math'
  | 'science'
  | 'space'
  | 'money'
  | 'climate'

// The bar across the top of the feed, in the order students see it.
export const FEED_TOPICS: { topic: FeedTopic; label: string }[] = [
  { topic: 'ai', label: 'AI' },
  { topic: 'cs', label: 'Coding' },
  { topic: 'math', label: 'Math' },
  { topic: 'science', label: 'Science' },
  { topic: 'space', label: 'Space' },
  { topic: 'money', label: 'Economics' },
  { topic: 'climate', label: 'Planet' },
]

export type FeedKind = 'long' | 'short' | 'fact' | 'activity'

// Something to do rather than watch or read. Tapping and typing only, so an
// activity never fights the feed's scrolling the way dragging would on a phone.
export type FeedActivity =
  | { type: 'match'; pairs: [left: string, right: string][] }
  | { type: 'type'; answers: string[]; explanation: string }

export type FeedCredit = { label: string; url: string }

export type FeedItem = {
  id: string // A YouTube video id, fact-something, or activity-something
  kind: FeedKind
  title: string
  channel: string // The channel, or the source of a fact or activity
  topic: FeedTopic
  // Lowercase words, used to connect an item to a roadmap and to what's liked.
  tags: string[]
  // Quick facts only.
  body?: string
  sourceUrl?: string
  evidence?: string
  // Activities only: what to do, and every source it draws on.
  activity?: FeedActivity
  credits?: FeedCredit[]
}

const makeVideo =
  (kind: FeedKind) =>
  (id: string, channel: string, topic: FeedTopic, title: string, tags: string[]): FeedItem => ({
    id,
    kind,
    title,
    channel,
    topic,
    tags,
  })
const long = makeVideo('long')
const short = makeVideo('short')

const THREE_BLUE = '3Blue1Brown'
const VERITASIUM = 'Veritasium'
const KURZGESAGT = 'Kurzgesagt – In a Nutshell'
const COMPUTERPHILE = 'Computerphile'
const REDUCIBLE = 'Reducible'
const CRASH_COURSE = 'CrashCourse'
const CODE_ORG = 'Code.org'
const STATQUEST = 'StatQuest with Josh Starmer'

// What belongs here (the owner, 2026-11-29): educational videos a student would
// be glad to see. Nothing about gambling or betting, and nothing built around
// blaming a named company or taking a political side, even when it's well
// made: "The BIG Problem with Prediction Markets" and "Why is my power bill
// so high?!?" were removed for that. Every video plays through YouTube's own
// player, credited to its channel.
export const FEED_VIDEOS: FeedItem[] = [
  long('GazC3A4OQTE', COMPUTERPHILE, 'cs', 'Dijkstra’s Algorithm', ['graph', 'shortest path', 'dijkstra']),
  long('ySN5Wnu88nE', COMPUTERPHILE, 'cs', 'A* (A Star) Search Algorithm', ['graph', 'shortest path', 'search']),
  long('dNRDvLACg5Q', COMPUTERPHILE, 'cs', 'Turing Machines Explained', ['computation', 'theory']),
  long('h7apO7q16V0', REDUCIBLE, 'cs', 'The Fast Fourier Transform (FFT): Most Ingenious Algorithm Ever?', ['fourier', 'divide and conquer']),
  long('B3y0RsVCyrw', REDUCIBLE, 'cs', 'Huffman Codes: An Information Theory Perspective', ['compression', 'tree', 'greedy']),
  long('ngCos392W4w', REDUCIBLE, 'cs', '5 Simple Steps for Solving Any Recursive Problem', ['recursion', 'recursive']),
  long('YX40hbAHx3s', 'hackerdashery', 'cs', 'P vs. NP and the Computational Complexity Zoo', ['complexity', 'theory']),
  long('kPRA0W1kECg', 'Timo Bingmann', 'cs', '15 Sorting Algorithms in 6 Minutes', ['sorting']),
  long('D6xkbGLQesk', 'CS Dojo', 'cs', 'Introduction to Big O Notation and Time Complexity', ['big o', 'complexity']),
  long('shs0KM3wKv8', 'HackerRank', 'cs', 'Data Structures: Hash Tables', ['hash', 'data structure']),
  long('KyUTuwz_b7Q', 'Computer Science Lessons', 'cs', 'Hash Tables and Hash Functions', ['hash', 'data structure']),
  long('rL8X2mlNHPM', CRASH_COURSE, 'cs', 'Intro to Algorithms: Crash Course Computer Science #13', ['sorting', 'graph']),

  long('aircAruvnKk', THREE_BLUE, 'ai', 'But what is a neural network?', ['neural network', 'deep learning']),
  long('IHZwWFHWa-w', THREE_BLUE, 'ai', 'Gradient descent, how neural networks learn', ['gradient', 'neural network', 'optimization']),
  long('Ilg3gGewQ5U', THREE_BLUE, 'ai', 'Backpropagation, intuitively', ['backpropagation', 'neural network']),
  long('wjZofJX0v4M', THREE_BLUE, 'ai', 'Transformers, the tech behind LLMs', ['transformer', 'language model']),
  long('eMlx5fFNoYc', THREE_BLUE, 'ai', 'Attention in transformers, step-by-step', ['attention', 'transformer']),
  long('LPZh9BOjkQs', THREE_BLUE, 'ai', 'Large Language Models explained briefly', ['language model', 'transformer']),
  long('zxQyTK8quyY', STATQUEST, 'ai', 'Transformer Neural Networks, ChatGPT’s foundation, Clearly Explained!!!', ['transformer', 'neural network']),
  long('CqOfi41LfDw', STATQUEST, 'ai', 'The Essential Main Ideas of Neural Networks', ['neural network']),
  long('R9OHn5ZF4Uo', 'CGP Grey', 'ai', 'AI Doesn’t Know Anything. It Just Passes Tests.', ['machine learning', 'neural network']),

  long('LnzuMJLZRdU', 'Ben Eater', 'cs', '“Hello, world” from scratch on a 6502 — Part 1', ['hardware', 'assembly']),
  long('O5nskjZ_GoI', CRASH_COURSE, 'cs', 'Early Computing: Crash Course Computer Science #1', ['history', 'hardware']),
  long('LN0ucKNX0hc', CRASH_COURSE, 'cs', 'Electronic Computing: Crash Course Computer Science #2', ['history', 'hardware']),
  long('1I5ZMmrOfnA', CRASH_COURSE, 'cs', 'How Computers Calculate - the ALU', ['hardware', 'binary']),
  long('FZGugFqdr60', CRASH_COURSE, 'cs', 'The Central Processing Unit (CPU)', ['hardware', 'cpu']),
  long('AEaKrq3SpW8', CRASH_COURSE, 'cs', 'The Internet: Crash Course Computer Science #29', ['internet', 'network']),
  long('Dxcc6ycZ73M', CODE_ORG, 'cs', 'What is the Internet?', ['internet', 'network']),
  long('5o8CwafCxnU', CODE_ORG, 'cs', 'The Internet: IP Addresses & DNS', ['internet', 'dns', 'network']),
  long('kBXQZMmiA4s', CODE_ORG, 'cs', 'The Internet: HTTP & HTML', ['http', 'html', 'web', 'internet']),
  long('ZghMPWGXexs', CODE_ORG, 'cs', 'The Internet: Encryption & Public Keys', ['encryption', 'cryptography', 'security']),
  long('AuYNXgO_f3Y', CODE_ORG, 'cs', 'The Internet: Cybersecurity & Crime', ['security', 'internet']),
  long('8aGhZQkoFbQ', 'JSConf', 'cs', 'What the heck is the event loop anyway?', ['javascript', 'event loop', 'web', 'asynchronous']),
  long('bBC-nXj3Ng4', THREE_BLUE, 'cs', 'But how does bitcoin actually work?', ['encryption', 'hash']),
  long('X8jsijhllIA', THREE_BLUE, 'cs', 'But what are Hamming codes? The origin of error correction', ['error correction', 'binary']),

  long('WUvTyaaNkzM', THREE_BLUE, 'math', 'The essence of calculus', ['calculus']),
  long('fNk_zzaMoSs', THREE_BLUE, 'math', 'Vectors | Chapter 1, Essence of linear algebra', ['linear algebra', 'vector']),
  long('kYB8IZa5AuE', THREE_BLUE, 'math', 'Linear transformations and matrices', ['linear algebra', 'matrix', 'matrices']),
  long('Ip3X9LOh2dk', THREE_BLUE, 'math', 'The determinant', ['linear algebra', 'matrix', 'matrices']),
  long('PFDu9oVAE-g', THREE_BLUE, 'math', 'Eigenvectors and eigenvalues', ['linear algebra', 'eigen']),
  long('spUNpyF58BY', THREE_BLUE, 'math', 'But what is the Fourier Transform? A visual introduction.', ['fourier']),
  long('r6sGWTCMz2k', THREE_BLUE, 'math', 'But what is a Fourier series? From heat flow to drawing with circles', ['fourier', 'differential']),
  long('p_di4Zn4wz4', THREE_BLUE, 'math', 'Differential equations, a tourist’s guide', ['differential', 'calculus']),
  long('HZGCoVF3YvM', THREE_BLUE, 'math', 'Bayes theorem, the geometry of changing beliefs', ['probability', 'bayes']),
  long('HeQX2HjkcNo', VERITASIUM, 'math', 'Math’s Fundamental Flaw', ['logic', 'theory']),
  long('094y1Z2wpJg', VERITASIUM, 'math', 'The Simplest Math Problem No One Can Solve - Collatz Conjecture', ['number theory', 'puzzle']),
  long('iSNsgj1OCLA', VERITASIUM, 'math', 'The Riddle That Seems Impossible Even If You Know The Answer', ['probability', 'puzzle']),
  long('s86-Z-CbaHA', 'Vsauce', 'math', 'The Banach–Tarski Paradox', ['infinity', 'puzzle']),

  long('DxL2HoqLbyA', VERITASIUM, 'science', 'The Most Misunderstood Concept in Physics', ['entropy', 'physics']),
  long('bHIhgxav9LY', VERITASIUM, 'science', 'The Biggest Misconception About Electricity', ['electricity', 'physics']),
  long('oI_X2cMHNe0', VERITASIUM, 'science', 'How Electricity Actually Works', ['electricity', 'physics']),
  long('1TKSfAkWWN0', VERITASIUM, 'science', 'How Special Relativity Makes Magnets Work', ['relativity', 'physics']),
  long('Iuv6hY6zsd0', VERITASIUM, 'science', 'The Original Double Slit Experiment', ['quantum', 'physics']),
  long('yCsgoLc_fzI', VERITASIUM, 'science', 'A Physics Professor Bet Me $10,000 I’m Wrong', ['physics']),
  long('e-P5IFTqB98', KURZGESAGT, 'space', 'Black Holes Explained – From Birth to Death', ['space', 'physics']),
  long('JhHMJCUmq28', KURZGESAGT, 'science', 'Quantum Computers Explained – Limits of Human Technology', ['quantum', 'hardware']),
  long('sNhhvQGsMEc', KURZGESAGT, 'space', 'The Fermi Paradox — Where Are All The Aliens?', ['space']),
  long('UjtOGPJ0URM', KURZGESAGT, 'space', 'Why Alien Life Would be our Doom - The Great Filter', ['space']),

  short('hiIIGMeMEuE', 'Kurzgesagt – In a Nutshell', 'science', 'What If You Never Slept?', ['sleep']),
  short('oNTaHYXQ4MM', 'Kurzgesagt – In a Nutshell', 'science', 'Humans Can Regrow an Organ', ['body']),
  short('RQprZZJIb6Y', 'Kurzgesagt – In a Nutshell', 'science', 'Your Skeleton Is Electric', ['body']),
  short('Kap7mRzr13w', 'Veritasium', 'science', 'Why doesn’t your heart get tired like other muscles do?', ['heart', 'body']),
  short('6U6Z6pb6ewI', 'Veritasium', 'science', 'When you lose weight where does it go?', ['weight', 'body']),
  short('bRQEWPA832A', '3Blue1Brown', 'ai', 'The last IMO problem AI could not solve', ['math', 'language model']),
  short('-7etvZSBxlk', '3Blue1Brown', 'ai', 'Measuring the entropy of English', ['language', 'entropy']),
  short('VQ2bV58QbH0', 'Two Minute Papers', 'ai', 'AlphaFold - The Most Important AI Breakthrough Ever Made', ['alphafold', 'biology']),
  short('MOviZKtFeHM', 'Two Minute Papers', 'ai', 'A Second Nobel Prize for AlphaFold?', ['alphafold', 'biology']),
  short('iz7elwbqZVI', 'Two Minute Papers', 'ai', 'Meet the AI “Co-Scientist” Changing Everything', ['machine learning', 'science']),
  short('WbF2bLbAUik', 'Fireship', 'cs', 'Big O explained with a deck of cards', ['big o', 'complexity']),
  short('fwBIZRq-vzY', 'Fireship', 'cs', '5 life-changing Linux tips', ['linux', 'command line']),
  short('oRBvLbdMKM0', 'Fireship', 'cs', 'This rubber duck can debug your code', ['debugging']),
  short('X8LglXSG53A', 'Fireship', 'cs', 'how god programmed birds probably', ['simulation']),
  long('BmBw827GgFA', 'Computerphile', 'cs', 'Mutex Explained', ['concurrency']),
  short('V_uq3v6xK-4', '3Blue1Brown', 'math', 'The Sphere Intersection Puzzle', ['puzzle', 'geometry']),
  short('ausLKMojXaY', '3Blue1Brown', 'math', 'The Phone Number puzzle', ['puzzle']),
  short('rYyJm1tD3d0', '3Blue1Brown', 'math', 'The jumping pegs puzzle', ['puzzle']),
  short('6XPlmCDNLNc', '3Blue1Brown', 'math', 'The 64 sugar cubes puzzle', ['puzzle']),
  short('wGffBCfrAsE', '3Blue1Brown', 'math', '100 random chords, how many intersections?', ['probability']),
  short('33_jJ4kIxfc', 'Numberphile', 'math', 'Blind Ranking Numbers (Terence Tao)', ['number theory']),
  long('oax6t6Of2WY', 'Numberphile', 'math', 'The Biggest Gaps Between Primes', ['primes', 'number theory']),
  long('-mXaU3N9e8Y', 'Numberphile', 'math', '2.685 is (almost) everywhere', ['number theory']),
  short('rL0qEmTRI-I', 'Veritasium', 'science', 'Why do deserts get cold at night?', ['heat', 'physics']),
  short('wxLc-gFORPQ', 'Veritasium', 'science', 'Is there something faster than light?', ['light', 'physics']),
  short('zEmabFZvdqA', 'Veritasium', 'science', 'What happens if I lower this weight into the water?', ['buoyancy', 'physics']),
  short('YBKuWCA5pug', 'minutephysics', 'science', 'Why do hot objects glow?', ['heat', 'physics']),
  short('XYfv0T2k4h8', 'minutephysics', 'science', 'Why some flames are blue and others are red?', ['fire', 'chemistry']),
  short('TM8JhXsPYTo', 'minutephysics', 'science', 'There Is No 4th Dimension', ['dimensions', 'physics']),
  short('GhduhIbH-iM', 'SciShow', 'science', 'Germ Theory Is Older Than You Think', ['microbiology', 'history']),
  long('4YvnVJRlQQs', 'minutephysics', 'science', 'The Wavy Window Paradox', ['light', 'physics']),
  long('sYdXa_yp0fc', 'minutephysics', 'science', 'Strings Don’t Vibrate The Way You Think', ['waves', 'physics']),
  short('bU9xvXyWrdk', 'minutephysics', 'space', 'How long is a day on the sun?', ['sun']),
  short('QP5Fs3AYuWE', 'NASA', 'space', '2026 Total Solar Eclipse Over Spain', ['sun', 'eclipse']),
  short('35No369rmq0', 'Kurzgesagt – In a Nutshell', 'space', 'What If We Cool Down the Sun?', ['sun']),
  long('wsOXT8-ALtY', 'SciShow Space', 'space', 'The Biggest Star In The Universe Is Too Small', ['stars']),
  long('UAApe31cFvk', 'SciShow Space', 'space', 'We Don’t Know Why Astronauts Get Motion Sick', ['astronauts', 'body']),
  long('kIXkIBWo6vE', 'MinuteEarth', 'space', 'Four Places We Might Find Aliens', ['aliens']),
  long('Cyl3X88KEgg', 'Kurzgesagt – In a Nutshell', 'space', 'Why Humanity Will Never Leave The Solar System', ['travel']),
  short('qmd5EdhPNwQ', 'Economics Explained', 'money', 'Why is lithium important?', ['economics']),
  long('3ez10ADR_gM', CRASH_COURSE, 'money', 'Intro to Economics: Crash Course Econ #1', ['economics', 'scarcity']),
  long('g9aDizJpd_s', CRASH_COURSE, 'money', 'Supply and Demand: Crash Course Economics #4', ['economics', 'markets']),
  long('T8-85cZRI9o', CRASH_COURSE, 'money', 'Inflation and Bubbles and Tulips: Crash Course Economics #7', ['economics', 'inflation']),
  long('p7HKvqRI_Bo', 'TED-Ed', 'money', 'How does the stock market work?', ['economics', 'markets']),
  long('F3QpgXBtDeo', KURZGESAGT, 'money', 'How The Stock Exchange Works (For Dummies)', ['economics', 'markets']),
  long('a_4eFB8pPwI', 'TED-Ed', 'money', '5 sneaky ways stores get you to spend more', ['spending', 'psychology']),
  long('duPUrUuofI0', 'SciShow Psych', 'science', 'Why Is It So Hard to Make a Decision?', ['decisions']),
  long('x06dB_jxsEk', 'SciShow Psych', 'science', 'How Our Brains Learn Consciousness', ['consciousness', 'brain']),
  long('dl0-TveDDGA', 'Kurzgesagt – In a Nutshell', 'science', 'Our Minds Are Weirder than You Think', ['consciousness', 'brain']),
  short('gHzXraNg2hI', 'SciShow', 'science', 'What Dinosaurs, Pyramids, and the Atomic Bomb Have in Common', ['science']),
  short('p2e8bp8onO8', 'SciShow', 'science', 'Rock, paper, scissors to defend alchemy', ['newton', 'alchemy']),
  short('gCnbYzYZRjg', 'CrashCourse', 'climate', 'The Ring of Fire', ['earthquake', 'geology']),
  short('Ksq2Fq69Yl8', 'CrashCourse', 'climate', 'Is the Yellowstone volcano going to erupt again?', ['volcano', 'geology']),
  short('xlNKNnXdtN4', 'Veritasium', 'climate', 'These ponds help support half the people on Earth', ['water', 'farming']),
  long('y5RqfQvCaBY', 'CrashCourse', 'climate', 'How Geologists Can Tell if the World is Warming', ['warming', 'geology']),
  long('9-JFgpMIb_I', 'CrashCourse', 'climate', 'What is Geothermal Energy?', ['energy', 'geology']),
  long('9PJvV5PYDm0', 'MinuteEarth', 'climate', 'Why Are Some Sunsets SO MUCH Better Than Others?', ['atmosphere']),
  long('jsAFbi4HgFg', 'MinuteEarth', 'climate', 'The Sea Turtle Cheat Code', ['animals']),
  short('tKWRxg0v1GY', 'Reactions', 'science', 'ice cream and latent heat of fusion', ['chemistry', 'dessert']),
  // One for each roadmap topic the Feed didn’t reach (2026-11-29): found with
  // YouTube’s search, kept to trusted educational channels, checked to play
  // embedded, and tagged with the words of their roadmap step.
  long('vYquumk4nWw', 'CS Dojo', 'cs', 'What Is Dynamic Programming and How To Use It', ['dynamic programming', 'algorithms']),
  long('fYq5PXgSsbE', 'Web Dev Simplified', 'cs', 'Learn Flexbox in 15 Minutes', ['css', 'layout']),
  long('Y7nhXvJ7yH8', 'Web Dev Simplified', 'cs', 'How to Handle Accessibility Like a Senior Dev', ['accessibility', 'web']),
  long('Tn6-PIqc4UM', 'Fireship', 'cs', 'React in 100 Seconds', ['react', 'components']),
  long('erEgovG9WBs', 'Fireship', 'cs', '100+ Web Development Things you Should Know', ['full project', 'web']),
  long('PaFPbb66DxQ', STATQUEST, 'ai', 'The Main Ideas of Fitting a Line to Data', ['regression', 'least squares']),
  long('EuBBz3bI-aA', STATQUEST, 'ai', 'Machine Learning Fundamentals: Bias and Variance', ['overfitting', 'generalization']),
  long('HGwBXDKFk9I', STATQUEST, 'ai', 'Image Classification with Convolutional Neural Networks', ['deep networks', 'convolution']),
  long('cQT33yu9pY8', 'Programming with Mosh', 'cs', 'Python Variables, with Examples', ['variables', 'python']),
  long('6iF8Xb7Z3wQ', 'Corey Schafer', 'cs', 'Python Loops and Iterations: For and While Loops', ['decisions and loops', 'loops', 'python']),
  long('NSbOtYzIQI0', 'CS Dojo', 'cs', 'How To Use Functions In Python', ['functions', 'python']),
  long('9OeznAkyQz4', 'Programming with Mosh', 'cs', 'How to Use Lists in Python', ['lists', 'dictionaries', 'python']),
  long('NIWwJbo-9_8', 'Corey Schafer', 'cs', 'Using Try/Except Blocks for Error Handling in Python', ['errors', 'exceptions', 'python']),
  long('ZDa-Z5JzLYM', 'Corey Schafer', 'cs', 'Python OOP: Classes and Instances', ['classes', 'objects', 'python']),
  long('CqvZ3vGoGs0', 'Corey Schafer', 'cs', 'Import Modules and Explore the Python Standard Library', ['modules', 'libraries', 'python']),
  long('OqjJjpjDRLc', 'IBM Technology', 'cs', 'What is a Relational Database?', ['tables', 'keys', 'databases']),
  long('YufocuHbYZo', 'Socratica', 'cs', 'SQL SELECT for Beginners', ['select', 'sql']),
  long('9yeOJ0ZMUYw', 'Socratica', 'cs', 'SQL Joins Explained', ['joining', 'joins', 'sql']),
  long('FztbYXeOEQ4', 'Bro Code', 'cs', 'SQL GROUP BY', ['group by', 'aggregates', 'sql']),
  long('GFQaEYEc8_8', 'Decomplexify', 'cs', 'Learn Database Normalization: 1NF to 5NF', ['designing tables', 'schemas', 'databases']),
  long('Jemuod4wKWo', 'Hussein Nasser', 'cs', 'What is a database index?', ['indexes', 'databases']),
  long('GAe5oB742dw', 'ByteByteGo', 'cs', 'ACID Properties in Databases With Examples', ['transactions', 'databases']),
  long('gI-qXk7XojA', CRASH_COURSE, 'cs', 'Boolean Logic & Logic Gates: Crash Course Computer Science #3', ['gates', 'boolean logic']),
  long('6JpLD3PUAZk', COMPUTERPHILE, 'cs', 'Why do CPUs Need Caches?', ['caches', 'memory']),
  long('t5NszbIerYc', COMPUTERPHILE, 'cs', 'Essentials: Pointer Power!', ['pointers', 'c programming']),
  long('lJf2i87jgFA', COMPUTERPHILE, 'cs', 'Self Compiling Compilers', ['compilers', 'interpreters']),
  long('26QPDBe-NB8', CRASH_COURSE, 'cs', 'Operating Systems: Crash Course Computer Science #18', ['processes', 'operating systems']),
  long('5lFnKYCZT5o', COMPUTERPHILE, 'cs', 'What’s Virtual Memory?', ['virtual memory', 'operating systems']),
  long('KN8YgJnShPM', CRASH_COURSE, 'cs', 'Files & File Systems: Crash Course Computer Science #20', ['file systems', 'files']),
  long('nH4qjmP2KEE', 'ByteByteGo', 'cs', 'Top 7 Most-Used Distributed System Patterns', ['distributed', 'systems design']),
  long('CGmTvukObOw', 'PowerCert Animated Videos', 'cs', 'Routing Tables, Explained', ['routing', 'ip addresses']),
  long('1BfCnjr_Vjg', 'Fireship', 'cs', 'WebSockets in 100 Seconds & Beyond', ['socket programming', 'networking']),
  long('lz9bQm3nZIM', 'freeCodeCamp.org', 'cs', 'How Hackers Think', ['attacker', 'security']),
  long('GSIDS_lvRv4', COMPUTERPHILE, 'cs', 'Public Key Cryptography', ['cryptography', 'encryption']),
  long('8ZtInClXe1Q', COMPUTERPHILE, 'cs', 'How NOT to Store Passwords!', ['passwords', 'authentication']),
  long('I4EWvMFj37g', 'Fireship', 'cs', 'Bash in 100 Seconds', ['command line', 'shell']),
  long('u6QfIXgjwGQ', 'Fireship', 'cs', 'Software Testing Explained in 100 Seconds', ['testing', 'unit tests']),
  long('-J3wNP6u5YU', 'CodeAesthetic', 'cs', 'Naming Things in Code', ['readable', 'code review']),
  long('tv-_1er1mWI', 'Fireship', 'cs', '10 Design Patterns Explained in 10 Minutes', ['design patterns', 'refactoring']),
  long('x3cANGNPyx0', 'ByteByteGo', 'cs', 'Why Google and Meta Put Billions of Lines of Code in One Repository', ['scale', 'monorepo']),
]
