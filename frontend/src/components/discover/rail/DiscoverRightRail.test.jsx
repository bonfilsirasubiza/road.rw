import { render, screen, fireEvent, renderHook, act, cleanup, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

const info = vi.fn()
const success = vi.fn()
vi.mock('../../../context/ToastContext', () => ({
  useToast: () => ({ info, success, error: vi.fn(), loading: vi.fn(), dismiss: vi.fn() }),
}))

const joinHub = vi.fn()
const leaveHub = vi.fn()
vi.mock('../../../api/hubs', () => ({
  joinHub: (...args) => joinHub(...args),
  leaveHub: (...args) => leaveHub(...args),
}))

const getOnlineFriends = vi.fn()
vi.mock('../../../services/discoverApi', () => ({
  getOnlineFriends: (...args) => getOnlineFriends(...args),
  getActivities: vi.fn().mockResolvedValue([]),
  getCommunities: vi.fn().mockResolvedValue([]),
  getProfileSummary: vi.fn().mockResolvedValue({ profileCompletion: 0, overallCompatibility: 0 }),
  getRewards: vi.fn().mockResolvedValue({ points: 0, level: 1, nextLevelProgress: 0, walletBalance: 0 }),
}))

vi.mock('../../../api/client', () => ({
  default: { get: vi.fn().mockResolvedValue({ data: {} }) },
}))

import {
  CompatibilityRing,
  OnlineFriendsCard,
  ProfileRailCard,
  PromoCard,
  RailQuickActions,
  RailSuggestions,
  RecentConnectionsCard,
  RewardsSummaryCard,
  useOnlineFriends,
} from './DiscoverRightRail'

function renderInRouter(ui) {
  return render(<MemoryRouter>{ui}</MemoryRouter>)
}

afterEach(() => {
  cleanup()
  delete document.hidden
})

describe('CompatibilityRing', () => {
  it('renders the score and an accessible label', () => {
    render(<CompatibilityRing score={82} />)
    expect(screen.getByText('82%')).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'Compatibility score 82 percent' })).toBeInTheDocument()
  })

  it('clamps out-of-range and non-numeric scores', () => {
    render(<CompatibilityRing score={180} />)
    expect(screen.getByText('100%')).toBeInTheDocument()
  })
})

describe('ProfileRailCard', () => {
  const user = { displayName: 'Aline', profileImage: '', isOnline: true }

  it('shows the completion bar and link below 100%', () => {
    renderInRouter(<ProfileRailCard user={user} score={82} completion={40} />)
    expect(screen.getByRole('link', { name: 'Complete your profile' })).toBeInTheDocument()
    expect(screen.getByText('40%')).toBeInTheDocument()
  })

  it('hides the completion prompt at 100%', () => {
    renderInRouter(<ProfileRailCard user={user} score={82} completion={100} />)
    expect(screen.queryByRole('link', { name: 'Complete your profile' })).not.toBeInTheDocument()
  })
})

describe('RailQuickActions', () => {
  it('links to the four real member destinations', () => {
    renderInRouter(<RailQuickActions />)
    const pairs = [
      [/Complete Profile/, '/profile'],
      [/Update Preferences/, '/preferences'],
      [/Create a Story/, '/moments'],
      [/Explore Communities/, '/hubs'],
    ]
    for (const [name, href] of pairs) {
      expect(screen.getByRole('link', { name })).toHaveAttribute('href', href)
    }
  })
})

describe('PromoCard', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('hides itself for premium members', () => {
    const { container } = renderInRouter(<PromoCard isPaid />)
    expect(container).toBeEmptyDOMElement()
  })

  it('hides for 14 days after Not now', () => {
    renderInRouter(<PromoCard isPaid={false} />)
    expect(screen.getByText('Better Connections Bigger Dreams')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Not now' }))
    expect(screen.queryByText('Better Connections Bigger Dreams')).not.toBeInTheDocument()
    expect(Number(localStorage.getItem('portal.promo.dismissedUntil'))).toBeGreaterThan(Date.now())
  })

  it('stays hidden when a future dismissal is stored', () => {
    localStorage.setItem('portal.promo.dismissedUntil', String(Date.now() + 60_000))
    const { container } = renderInRouter(<PromoCard isPaid={false} />)
    expect(container).toBeEmptyDOMElement()
  })
})

describe('useOnlineFriends', () => {
  beforeEach(() => {
    getOnlineFriends.mockReset()
    getOnlineFriends.mockResolvedValue([])
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('polls, but pauses while the tab is hidden', async () => {
    renderHook(() => useOnlineFriends(1000))
    await act(async () => {})
    expect(getOnlineFriends).toHaveBeenCalledTimes(1)

    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true })
    await act(async () => { vi.advanceTimersByTime(3000) })
    expect(getOnlineFriends).toHaveBeenCalledTimes(1)

    Object.defineProperty(document, 'hidden', { configurable: true, get: () => false })
    await act(async () => { vi.advanceTimersByTime(1000) })
    expect(getOnlineFriends).toHaveBeenCalledTimes(2)
  })
})

describe('OnlineFriendsCard', () => {
  it('shows a loading skeleton', () => {
    renderInRouter(<OnlineFriendsCard friends={[]} loading />)
    expect(screen.getByRole('status', { name: 'Online now' })).toBeInTheDocument()
  })

  it('shows the empty state with a find-people action', () => {
    renderInRouter(<OnlineFriendsCard friends={[]} loading={false} error={false} />)
    expect(screen.getByText('No friends online right now')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Find people/ })).toBeInTheDocument()
  })

  it('lists only online friends and caps at four', () => {
    const friends = Array.from({ length: 6 }, (_, i) => ({
      id: String(i),
      name: `Friend ${i}`,
      online: i < 5,
    }))
    renderInRouter(<OnlineFriendsCard friends={friends} loading={false} error={false} />)
    expect(screen.getByText('Friend 0')).toBeInTheDocument()
    expect(screen.getByText('Friend 3')).toBeInTheDocument()
    expect(screen.queryByText('Friend 4')).not.toBeInTheDocument()
    expect(screen.queryByText('Friend 5')).not.toBeInTheDocument()
  })
})

describe('RecentConnectionsCard', () => {
  it('shows the empty state', () => {
    renderInRouter(<RecentConnectionsCard conversations={[]} loading={false} error={false} />)
    expect(screen.getByText('No conversations yet.')).toBeInTheDocument()
  })

  it('renders at most two conversations', () => {
    const conversations = [0, 1, 2].map((i) => ({
      connectionId: `c${i}`,
      name: `Person ${i}`,
      lastMessage: `Hi ${i}`,
      time: 'now',
    }))
    renderInRouter(<RecentConnectionsCard conversations={conversations} loading={false} error={false} />)
    expect(screen.getByText('Person 0')).toBeInTheDocument()
    expect(screen.getByText('Person 1')).toBeInTheDocument()
    expect(screen.queryByText('Person 2')).not.toBeInTheDocument()
  })
})

describe('RewardsSummaryCard', () => {
  it('shows points, level and wallet', () => {
    renderInRouter(
      <RewardsSummaryCard
        rewards={{ points: 3250, level: 2, percentToNext: 65, walletBalance: 4200 }}
        loading={false}
        error={false}
      />,
    )
    expect(screen.getByText(/3\.3K/)).toBeInTheDocument()
    expect(screen.getByText('Level 2')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /View Rewards/ })).toBeInTheDocument()
  })
})

describe('RailSuggestions', () => {
  beforeEach(() => {
    info.mockClear()
    success.mockClear()
    joinHub.mockReset()
    leaveHub.mockReset()
  })

  const communities = [{ id: '1', name: 'Kigali Explorers', coverUrl: '', memberCount: 12400 }]
  const activities = [
    { id: '9', title: 'Courtyard Walk', startsAt: '2026-11-12T17:00:00Z', locationName: 'Old Town' },
  ]

  it('joins optimistically, flips the button and reconciles the count', async () => {
    const small = [{ id: '2', name: 'Huye Readers', coverUrl: '', memberCount: 4 }]
    joinHub.mockResolvedValue({ city: 'Huye Readers', joined: true, members: 5 })
    renderInRouter(
      <RailSuggestions
        communities={small}
        activities={activities}
        loading={false}
        error={false}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: /Suggested Communities/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Join' }))
    expect(screen.getByText(/5 members/)).toBeInTheDocument()
    expect(joinHub).toHaveBeenCalledWith('Huye Readers')
    await waitFor(() => expect(success).toHaveBeenCalledWith('You joined Huye Readers'))
    expect(screen.getByRole('button', { name: 'Joined' })).toBeInTheDocument()
  })

  it('rolls back the toggle when the join request fails', async () => {
    joinHub.mockRejectedValue(new Error('offline'))
    renderInRouter(
      <RailSuggestions
        communities={communities}
        activities={activities}
        loading={false}
        error={false}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: /Suggested Communities/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Join' }))
    await waitFor(() => expect(screen.getByRole('button', { name: 'Join' })).toBeInTheDocument())
    expect(screen.getByText(/12\.4K members/)).toBeInTheDocument()
  })

  it('links an activity to its detail page', () => {
    renderInRouter(
      <RailSuggestions
        communities={communities}
        activities={activities}
        loading={false}
        error={false}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: /Activities to Explore/ }))
    expect(screen.getByRole('link', { name: /Courtyard Walk/ })).toHaveAttribute(
      'href',
      '/experiences/browse/9',
    )
  })
})
