import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

// Dedicated Vitest config so the dev/build config (vite.config.js) is not
// burdened with test-only settings. jsdom gives components a DOM; the setup
// file wires @testing-library/jest-dom matchers onto Vitest's expect.
export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.js'],
    include: ['src/**/*.{test,spec}.{js,jsx}'],
    css: false,
    restoreMocks: true,
  },
})
