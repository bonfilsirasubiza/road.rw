import { describe, expect, it, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import LandingChatbot from './LandingChatbot'
import { useLandingData } from './useLandingData'
import { askLandingChatbot } from '../../api/landing'

vi.mock('./useLandingData', () => {
  const settings = {
    support_email: 'support@roadnet.com',
    support_phone: '+250788123456',
    whatsapp: '',
    working_hours: 'Monâ€“Fri 9:00â€“17:00',
  }
  const cms = {
    heroImages: [],
    slides: [],
    chatbotQuestions: [
      { id: 1, question: 'What is ROAD.rw?', answer: 'ROAD.rw is a platform for meaningful connection across cities, cultures and borders.', category: 'general' },
      { id: 2, question: 'How do I create a profile?', answer: 'Sign up with email, verify your phone, and add who you are and what you are looking for.', category: 'onboarding' },
      { id: 3, question: 'What experiences can I book?', answer: 'You can book travel, wellness, culture and music experiences from verified providers.', category: 'experiences' },
    ],
    activities: [],
    announcements: [],
    banners: [],
    faqs: [],
  }
  const useLandingDataMock = vi.fn(() => ({
    data: null,
    stats: null,
    moments: [],
    events: [],
    safety: null,
    hubs: [],
    settings,
    cms,
    loading: false,
    error: false,
  }))
  return {
    default: useLandingDataMock,
    useLandingData: useLandingDataMock,
  }
})

vi.mock('../../api/landing', () => {
  const chatbotAnswers = {
    'What is ROAD.rw?': {
      answer: 'ROAD.rw is a platform for meaningful connection across cities, cultures and borders.',
      contact: { email: 'support@roadnet.com' },
    },
    'How do I create a profile?': {
      answer:
        'Sign up with email, verify your phone, and add who you are and what you are looking for.',
      contact: {},
    },
    'What experiences can I book?': {
      answer:
        'You can book travel, wellness, culture and music experiences from verified providers.',
      contact: {},
    },
  }
  return {
    askLandingChatbot: vi.fn(({ question }) => {
      const answerObj = chatbotAnswers[question]
      if (answerObj) {
        return Promise.resolve({ answer: answerObj.answer, contact: answerObj.contact })
      }
      return Promise.reject(new Error('API request failed'))
    }),
    submitSupportMessage: vi.fn(() => Promise.resolve({ success: true })),
  }
})

describe('LandingChatbot quickâ€‘reply integration', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders default quick replies when chatbotQuestions are provided', async () => {
    const { getByText } = render(<LandingChatbot open />)
    // quick replies should be present as buttons
    const replies = screen.getAllByRole('button', {
      name: /What is ROAD\.rw\?|How do I create a profile\?|What experiences can I book\?/i,
    })
    expect(replies).toHaveLength(3)
  })

  it('clicking a quick reply submits the question and displays the answer', async () => {
    const { getByText } = render(<LandingChatbot open />)
    // click first quick reply
    const firstReply = screen.getByRole('button', { name: /What is ROAD\.rw\?/i })
    await userEvent.click(firstReply)

    // answer should appear
    const answer = screen.getByText(/ROAD\.rw is a platform for meaningful connection/)
    expect(answer).toBeInTheDocument()

    // contact email should be shown
    const contact = screen.getByText(/support@roadnet\.com/)
    expect(contact).toBeInTheDocument()
  })

  it('shows loading state while pending', async () => {
    vi.mocked(askLandingChatbot).mockImplementationOnce(() => new Promise(() => {}))
    render(<LandingChatbot open />)
    // click a quick reply
    const firstReply = screen.getByRole('button', { name: /What is ROAD\.rw\?/i })
    await userEvent.click(firstReply)

    // pending indicator should be present while the request is unresolved
    const loading = await screen.findByText(/Thinkingâ€¦/)
    expect(loading).toBeInTheDocument()
  })

  it('shows error when the API fails', async () => {
    vi.mocked(askLandingChatbot).mockRejectedValueOnce(new Error('network'))
    render(<LandingChatbot open />)
    // click first quick reply with a rejecting API
    const firstReply = screen.getByRole('button', { name: /What is ROAD\.rw\?/i })
    await userEvent.click(firstReply)
    // error state should be set from the caught API error
    const error = await screen.findByText(
      /That did not go through. Please try again, or leave a message below./,
    )
    expect(error).toBeInTheDocument()
  })

  it('falls back to support contact when no answer is matched', async () => {
    vi.mocked(askLandingChatbot).mockResolvedValueOnce({ answer: '', contact: {} })
    render(<LandingChatbot open />)
    // type a custom question that is not in the predefined answers
    const input = screen.getByLabelText('Ask the ROAD.rw assistant a question')
    await userEvent.type(input, 'How do I delete my account?')
    await userEvent.click(screen.getByRole('button', { name: /Send question/i }))

    // should show generic fallback text when the API returns no answer
    const fallback = await screen.findByText(/I do not have a saved answer for that yet/)
    expect(fallback).toBeInTheDocument()

    // contact info should be present
    const contact = screen.getByText(/support@roadnet\.com/)
    expect(contact).toBeInTheDocument()
  })
})
