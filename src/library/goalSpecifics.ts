import { PURPOSES } from './purposes'
import { SUBJECTS, type LibraryResource, type Subject, type Topic } from './subjects'

// A goal often says more than its subject covers: "learn ML for medical
// imaging" is Machine Learning, but nothing in the subject is about medical
// imaging. This finds those extra words, so the roadmap can end with a step
// for them (the owner asked for it, 2026-11-29).

// Words that carry no subject of their own: how people phrase a goal.
const FILLER = new Set(
  `a an the and or but so to of in on at for from with without into onto about by as is are was be been being am
  i i'm im me my mine we our you your it its this that these those there here what which who whom whose how why
  when where whether if then than also just really very more most some any all each every both either own
  want wanna would like love need needs have has had get got getting go going gonna can could should will may
  might must do does did doing done make made making build building use using learn learning learned study
  studying understand understanding know knowing figure explore exploring dive deep deeper better good great
  best basics basic fundamentals fundamental intro introduction beginner beginners advanced intermediate
  master mastering improve improving practice practicing prepare preparing prep ready start starting started
  begin beginning finally next soon this year semester spring summer fall winter month week weeks months
  class classes course courses lecture lectures exam exams midterm final finals test tests grade grades
  pass passing ace acing help helps helping work works working way ways thing things stuff something
  everything anything topic topics subject subjects field area areas domain concepts concept ideas idea
  cs computer science programming code coding new skill skills career future one two three day days time
  because since while until still even feel confident comfortable enough well before after first last fast
  faster quick quickly easy easier hard simple different other another become becoming developer developers
  engineer engineers find finding write writing read reading question questions contribute contributing
  dev devs development develop developing app apps application applications project projects task tasks boring automate
  automating script scripts scripting notation notes solve solving problem problems run running create
  creating real world everyday daily life people friends team company companies someday eventually actually
  scratch total complete completely absolute novice newbie noob no not experience prior background ground up level`
    .split(/\s+/)
    .filter(Boolean),
)

const MAX_WORDS = 5

const wordsOf = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9+#.'\s-]/g, ' ')
    .split(/\s+/)
    .map((word) => word.replace(/^[.'-]+|[.'-]+$/g, ''))
    .filter(Boolean)

const asText = (words: string[]) => ` ${words.join(' ')} `
const mentions = (text: string, keyword: string) => text.includes(` ${wordsOf(keyword).join(' ')} `)

// The goal's words that neither the subject nor the student's purpose
// accounts for, in the order they were written, or null when there are none
// worth a step. "learn ML for medical imaging" → "medical imaging".
export function goalSpecifics(statement: string, subject: Subject): string | null {
  const words = wordsOf(statement)
  const text = asText(words)
  const covered = new Set<string>()
  const keywords = [
    ...subject.keywords,
    ...subject.topics.flatMap((topic) => topic.keywords),
    ...PURPOSES.flatMap((purpose) => purpose.keywords),
  ]
  for (const keyword of keywords) {
    if (mentions(text, keyword)) for (const word of wordsOf(keyword)) covered.add(word)
  }
  const extra = words.filter(
    (word) => !covered.has(word) && !FILLER.has(word) && !/^\d+$/.test(word) && word.length > 1,
  )
  const unique = [...new Set(extra)].slice(0, MAX_WORDS)
  return unique.length > 0 ? unique.join(' ') : null
}

export type GoalMatch = { topic: Topic; resource: LibraryResource }

const MAX_MATCHES = 3

// Library topics from any subject that the extra words name, other than
// those already on the roadmap, with one resource each: "ML with SQL" finds
// the Databases topics. A subject named outright, with no topic, gives its
// first topic.
export function libraryMatches(specifics: string, onRoadmap: Set<string>): GoalMatch[] {
  const text = asText(wordsOf(specifics))
  const matches: GoalMatch[] = []
  for (const subject of SUBJECTS) {
    const named = subject.topics.filter((topic) => topic.keywords.some((keyword) => mentions(text, keyword)))
    const topics = named.length > 0 ? named : subject.keywords.some((k) => mentions(text, k)) ? subject.topics.slice(0, 1) : []
    for (const topic of topics) {
      if (!onRoadmap.has(topic.id) && topic.resources[0]) matches.push({ topic, resource: topic.resources[0] })
    }
  }
  return matches.slice(0, MAX_MATCHES)
}

// What each subject is called in a search, so "medical imaging" is searched
// as "medical imaging machine learning", not on its own.
const SEARCH_CONTEXT: Record<string, string> = {
  dsa: 'algorithms',
  web: 'web development',
  ml: 'machine learning',
  python: 'python',
  databases: 'databases',
  systems: 'computer systems',
  'networks-security': 'computer networks security',
  swe: 'software engineering',
}

// Searches of trusted places for the extra words, for when the library has
// nothing on them. Each title says plainly that it's a search.
export function goalSearches(specifics: string, subject: Subject): LibraryResource[] {
  const query = `${specifics} ${SEARCH_CONTEXT[subject.id] ?? subject.title}`
  const q = encodeURIComponent(query)
  return [
    { title: `Search MIT OpenCourseWare for “${query}”`, url: `https://ocw.mit.edu/search/?q=${q}`, kind: 'course' },
    { title: `Search YouTube for lectures on “${query}”`, url: `https://www.youtube.com/results?search_query=${encodeURIComponent(`${query} lecture`)}`, kind: 'video' },
    { title: `Search Google Scholar for papers on “${query}”`, url: `https://scholar.google.com/scholar?q=${q}`, kind: 'paper' },
  ]
}
