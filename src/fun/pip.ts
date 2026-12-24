// What Pip, the study buddy, says. Kept apart from the drawing so the wording
// can be tested, and so it can respond to how the student is actually doing.

export type PipContext = {
  // A session running right now (a cold-user test found Pip asking for a
  // first session while the timer ran, 2026-11-29).
  studying?: boolean
  sessionCount: number
  streak: number
  studiedToday: boolean
  dayNumber: number
}

const EVERYDAY_LINES = [
  'One small step today beats a perfect plan tomorrow.',
  'Twenty-five minutes. That’s all I’m asking.',
  'Curious about something? Good. Start there.',
  'Confused is just the step before understanding.',
]

export function pipLine({ studying, sessionCount, streak, studiedToday, dayNumber }: PipContext): string {
  if (studying) return 'Studying now? I’ll be right here when you’re done.'
  if (sessionCount === 0) return 'Hi, I’m Pip! Start one session and I’ll keep you company.'
  if (studiedToday && streak >= 2) return `${streak} days in a row. I’m a little bit in awe.`
  if (studiedToday) return 'You showed up today. That’s the hard part.'
  if (streak >= 1) return `Your ${streak}-day streak is waiting. Shall we?`
  return EVERYDAY_LINES[dayNumber % EVERYDAY_LINES.length]
}

export function pipLogLine({ sessionCount, streak }: Pick<PipContext, 'sessionCount' | 'streak'>): string {
  if (sessionCount === 0) return 'Your first session puts the first star in this sky.'
  if (streak >= 2) return `${streak}-day streak! Every star up there is time you chose to study.`
  return 'Every star up there is time you chose to study.'
}

export const POKE_LINES = [
  'Hey! That tickles.',
  'Aren’t you supposed to be studying?',
  'Okay, you’re onto something.',
  'One more and I’ll show you a secret.',
]
export const POKES_TO_PLAY = POKE_LINES.length + 1
