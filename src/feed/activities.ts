import type { FeedActivity, FeedCredit, FeedItem, FeedTopic } from './videos'

// Small things to do in the feed, each credited to the pages it draws on.
// Answers come from those pages (the facts in facts.ts quote the same ones),
// and two use resources from the roadmap library, so a student studying that
// step sees them marked "From your roadmap".
const activity = (
  slug: string,
  topic: FeedTopic,
  title: string,
  body: string,
  task: FeedActivity,
  credits: FeedCredit[],
  tags: string[],
): FeedItem => ({
  id: `activity-${slug}`,
  kind: 'activity',
  topic,
  title,
  body,
  activity: task,
  credits,
  channel: credits[0].label,
  sourceUrl: credits[0].url,
  tags,
})

export const FEED_ACTIVITIES: FeedItem[] = [
  activity(
    'data-structures',
    'cs',
    'What is each one best at?',
    'Tap an item on the left, then what it’s best at on the right.',
    {
      type: 'match',
      pairs: [
        ['Array', 'Jump to any position instantly'],
        ['Linked list', 'Add to the front without shifting anything'],
        ['Hash table', 'Find a value by its key in about one step'],
        ['Binary search', 'Find an item in a sorted list by halving'],
      ],
    },
    [{ label: 'Open Data Structures — Pat Morin', url: 'https://opendatastructures.org/ods-java/2_Array_Based_Lists.html' }],
    ['arrays', 'linked list', 'hash', 'binary search', 'data structures'],
  ),
  activity(
    'protocols',
    'cs',
    'Which protocol does which job?',
    'Every web page you load uses all four. Tap a protocol, then its job.',
    {
      type: 'match',
      pairs: [
        ['DNS', 'Turns a name like example.com into an address'],
        ['IP', 'Addresses packets and routes them between networks'],
        ['TCP', 'Delivers a reliable, in-order stream'],
        ['HTTP', 'Asks a server for a web page'],
      ],
    },
    [{ label: 'Computer Networks: A Systems Approach', url: 'https://book.systemsapproach.org/foundation.html' }],
    ['networks', 'tcp', 'dns', 'http', 'internet'],
  ),
  activity(
    'ai-milestones',
    'ai',
    'Put a year on each AI milestone',
    'Tap a year, then what happened.',
    {
      type: 'match',
      pairs: [
        ['1956', '“Artificial intelligence” gets its name at a Dartmouth workshop'],
        ['2017', 'The Transformer: a network built on attention alone'],
        ['2024', 'A Nobel Prize for predicting protein structures with AI'],
      ],
    },
    [
      { label: 'Dartmouth College', url: 'https://home.dartmouth.edu/about/artificial-intelligence-ai-coined-dartmouth' },
      { label: 'arXiv', url: 'https://arxiv.org/abs/1706.03762' },
      { label: 'The Nobel Prize', url: 'https://www.nobelprize.org/prizes/chemistry/2024/press-release/' },
    ],
    ['history', 'transformer', 'alphafold'],
  ),
  activity(
    'venus-day',
    'space',
    'How long is a day on Venus?',
    'Type your guess, in Earth days.',
    { type: 'type', answers: ['243'], explanation: '243 Earth days — longer than its year, which takes only 225.' },
    [{ label: 'NASA', url: 'https://science.nasa.gov/venus/venus-facts/' }],
    ['planets'],
  ),
  activity(
    'fdic',
    'money',
    'How much of your bank balance is insured?',
    'Type the amount, in dollars, that deposits are insured to at each FDIC-insured bank.',
    { type: 'type', answers: ['250000'], explanation: 'Each FDIC-insured bank covers your deposits up to at least $250,000.' },
    [{ label: 'FDIC', url: 'https://www.fdic.gov/resources/deposit-insurance/' }],
    ['banking'],
  ),
  activity(
    'birthday',
    'math',
    'Guess the birthday number',
    'How many people do you need for at least a 50% chance that two share a birthday?',
    { type: 'type', answers: ['23'], explanation: 'Just 23 — far fewer than most people guess.' },
    [{ label: 'Wolfram MathWorld', url: 'https://mathworld.wolfram.com/BirthdayProblem.html' }],
    ['probability', 'puzzle'],
  ),
]

// Compares typed answers loosely: "$250,000", "250000" and " 250 000 " match.
export const normalizeAnswer = (text: string) => text.toLowerCase().replace(/[\s$,]/g, '')
