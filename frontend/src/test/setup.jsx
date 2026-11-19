// Vitest global setup.
// Registers @testing-library/jest-dom matchers (toBeInTheDocument, …) and a
// couple of jsdom shims the app relies on that jsdom does not implement.
// Mocks axios so tests do not make real network calls.
import '@testing-library/jest-dom/vitest'
import { vi } from 'vitest'
import axios from 'axios'

if (axios && axios.create) {
  axios.create = vi.fn(() => ({
    get: vi.fn().mockResolvedValue({ data: {} }),
    post: vi.fn().mockResolvedValue({ data: {} }),
    delete: vi.fn().mockResolvedValue({ data: {} }),
    put: vi.fn().mockResolvedValue({ data: {} }),
    interceptors: {
      request: { use: vi.fn(() => vi.fn()) },
      response: { use: vi.fn(() => vi.fn()) },
    },
  }))
}

if (typeof window !== 'undefined' && !window.matchMedia) {
  window.matchMedia = (query) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener() {},
    removeListener() {},
    addEventListener() {},
    removeEventListener() {},
    dispatchEvent() {
      return false
    },
  })
}
