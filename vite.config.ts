import react from '@vitejs/plugin-react'
import { configDefaults, defineConfig } from 'vitest/config'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  test: {
    setupFiles: ['./src/test/setup.ts'],
    // Whole-app tests can be slow on a busy computer; slow isn't the same as broken.
    testTimeout: 60_000,
    // Link checks need the internet, so they only run via `npm run check-links`.
    exclude: [...configDefaults.exclude, 'src/**/*.links.test.ts'],
  },
})
