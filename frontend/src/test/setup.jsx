// Vitest global setup.
// Registers @testing-library/jest-dom matchers (toBeInTheDocument, …) and a
// couple of jsdom shims the app relies on that jsdom does not implement.
// Mocks axios so tests do not make real network calls.
import '@testing-library/jest-dom/vitest'

// Mock axios so tests do not make real network calls
const axios = require('axios')
if (axios && axios.create) {
  const originalCreate = axios.create
  axios.create = jest.fn(() => ({
    get: jest.fn().mockResolvedValue({ data: {} }),
    post: jest.fn().mockResolvedValue({ data: {} }),
    delete: jest.fn().mockResolvedValue({ data: {} }),
    put: jest.fn().mockResolvedValue({ data: {} }),
    interceptors: {
      request: { use: jest.fn(() => jest.fn()) },
      response: { use: jest.fn(() => jest.fn()) }
    }
  })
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