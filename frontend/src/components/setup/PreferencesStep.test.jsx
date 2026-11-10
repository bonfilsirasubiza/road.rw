import { describe, it, expect, vi, beforeEach } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import PreferencesStep from './PreferencesStep'

function renderPrefs(overrides = {}) {
  const data = {
    preferences: {
      intentions: [],
      geoScopes: [],
      diasporaLive: '',
      diasporaOrigin: '',
      diasporaConnect: '',
      intercontinentalMode: '',
      ...overrides.preferences,
    },
  }
  const updatePreferences = vi.fn((field, value) => {
    data.preferences[field] = value
  })
  const goNext = vi.fn()
  const goBack = vi.fn()
  return {
    ...render(
      <PreferencesStep
        data={data}
        updatePreferences={updatePreferences}
        goNext={goNext}
        goBack={goBack}
      />
    ),
    updatePreferences,
    goNext,
    data,
  }
}

describe('PreferencesStep', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('blocks next when no intention or geo scope selected', () => {
    const { goNext } = renderPrefs()
    fireEvent.click(screen.getByRole('button', { name: /Next/i }))
    expect(goNext).not.toHaveBeenCalled()
  })

  it('allows next when intention and geo scope selected', () => {
    const { goNext } = renderPrefs({
      preferences: { intentions: ['MARRIAGE'], geoScopes: ['LOCAL'] },
    })
    fireEvent.click(screen.getByRole('button', { name: /Next/i }))
    expect(goNext).toHaveBeenCalled()
  })

  it('toggles intentions chips', () => {
    const { updatePreferences } = renderPrefs({
      preferences: { intentions: ['MARRIAGE'], geoScopes: ['LOCAL'] },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Friendship' }))
    const call = updatePreferences.mock.calls.find(([f]) => f === 'intentions')
    expect(call).toBeDefined()
    expect(call[1]).toContain('MARRIAGE')
    expect(call[1]).toContain('FRIENDSHIP')
  })

  it('toggles geo scope chips', () => {
    const { updatePreferences } = renderPrefs({
      preferences: { intentions: ['MARRIAGE'], geoScopes: ['LOCAL'] },
    })
    fireEvent.click(screen.getByRole('button', { name: 'National' }))
    const call = updatePreferences.mock.calls.find(([f]) => f === 'geoScopes')
    expect(call).toBeDefined()
    expect(call[1]).toContain('LOCAL')
    expect(call[1]).toContain('NATIONAL')
  })
})
