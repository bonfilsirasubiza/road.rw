import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import FinalReviewStep from './FinalReviewStep'

function renderReview(overrides = {}) {
  const data = {
    bio: 'A story about me.',
    gender: 'FEMALE',
    dob: '1990-01-01',
    whatBringsYouHere: 'MEANINGFUL_RELATIONSHIP',
    interests: ['Travel', 'Music'],
    chosenLanguages: ['English', 'Kinyarwanda'],
    photos: {},
    preferences: {
      intentions: ['MARRIAGE'],
      geoScopes: ['LOCAL'],
      diasporaLive: '',
      diasporaOrigin: '',
      diasporaConnect: '',
      intercontinentalMode: '',
    },
    ...overrides.data,
  }
  const jumpTo = vi.fn((i) => i)
  return {
    ...render(
      <FinalReviewStep
        data={data}
        goBack={vi.fn()}
        complete={vi.fn().mockResolvedValue(undefined)}
        jumpTo={jumpTo}
      />
    ),
    jumpTo,
    data,
  }
}

describe('FinalReviewStep', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('displays personal details, bio and languages', () => {
    renderReview()
    expect(screen.getByText(/Female/)).toBeInTheDocument()
    expect(screen.getByText('A story about me.')).toBeInTheDocument()
    expect(screen.getByText('English, Kinyarwanda')).toBeInTheDocument()
  })

  it('shows "---" for missing personal details', () => {
    renderReview({ data: { gender: '', dob: '' } })
    expect(screen.getAllByText('---').length).toBeGreaterThanOrEqual(1)
  })

  it('does not render removed contact rows', () => {
    renderReview()
    expect(screen.queryByText('Nationality')).not.toBeInTheDocument()
    expect(screen.queryByText('Location')).not.toBeInTheDocument()
    expect(screen.queryByText('Phone')).not.toBeInTheDocument()
    expect(screen.queryByText('Address')).not.toBeInTheDocument()
  })

  it('has working Edit links that call jumpTo', () => {
    const { jumpTo } = renderReview()
    const editLinks = screen.getAllByRole('button', { name: /Edit/i })
    expect(editLinks.length).toBeGreaterThan(0)
    fireEvent.click(editLinks[0])
    expect(jumpTo).toHaveBeenCalled()
  })

  it('displays interests and preferences', () => {
    renderReview()
    expect(screen.getByText('Travel, Music')).toBeInTheDocument()
    expect(screen.getByText('Marriage')).toBeInTheDocument()
    expect(screen.getByText('Local')).toBeInTheDocument()
  })
})
