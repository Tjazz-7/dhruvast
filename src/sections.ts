export type SectionInfo = {
  path: string
  title: string
  description: string
  // Lit up in the sidebar so it stands apart from the study sections.
  special?: boolean
}

// Each page's name and a one-line blurb, shown as the sidebar link's tooltip.
export const SECTIONS = {
  goals: {
    path: '/goals',
    title: 'Goals',
    description:
      'Describe what you want to achieve, and Dhruvast will suggest a roadmap you can shape to fit you.',
  },
  roadmap: {
    path: '/roadmap',
    title: 'Roadmap',
    description: 'Your path, one step at a time, with hand-picked resources for each stage.',
  },
  log: {
    path: '/log',
    title: 'Study log',
    description: 'Your hours, kept in two groups: roadmap study and your own topics.',
  },
  feed: {
    path: '/feed',
    title: 'Feed',
    description: 'Educational videos in the domains you choose, tailored by what you like.',
    special: true,
  },
} satisfies Record<string, SectionInfo>

export const SECTION_LIST: SectionInfo[] = Object.values(SECTIONS)
