import { defineConfig } from 'vitest/config'

// Only the internet-dependent link check; see src/library/resources.links.test.ts.
export default defineConfig({
  test: {
    include: ['src/**/*.links.test.ts'],
  },
})
