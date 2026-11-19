import { act, render, screen, waitFor } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { MemoryRouter } from 'react-router-dom'

const info = vi.fn()
const success = vi.fn()
const error = vi.fn()
vi.mock('../../context/ToastContext', () => ({
  useToast: () => ({
    info,
    success,
    error,
    loading: vi.fn(),
    dismiss: vi.fn(),
  }),
}))

import PopularCommunities from './PopularCommunities'

const community = { id: '1', name: 'Kigali Explorers', coverUrl: '', memberCount: 12400 }

const renderWithRouter = (ui) => render(<MemoryRouter>{ui}</MemoryRouter>)

describe('PopularCommunities', () => {
  beforeEach(() => {
    info.mockClear()
    success.mockClear()
    error.mockClear()
  })

  it('shows a skeleton while loading', () => {
    renderWithRouter(<PopularCommunities communities={[]} loading />)
    expect(screen.getByRole('status', { name: 'Popular Communities' })).toBeInTheDocument()
  })

  it('shows the empty state (no error text) when there are no communities', () => {
    renderWithRouter(<PopularCommunities communities={[]} />)
    expect(screen.getByText('Communities are forming. Check back soon.')).toBeInTheDocument()
    expect(
      screen.queryByText("That didn't work. Check your connection and try again."),
    ).not.toBeInTheDocument()
  })

  it('renders a community with a compact member count', () => {
    renderWithRouter(<PopularCommunities communities={[community]} />)
    expect(screen.getByText('Kigali Explorers')).toBeInTheDocument()
    expect(screen.getByText(/12\.4K/)).toBeInTheDocument()
  })

  it('bumps the member count optimistically and reconciles with the server', async () => {
    const small = { id: '2', name: 'Huye Readers', coverUrl: '', memberCount: 4 }
    const onJoin = vi.fn().mockResolvedValue({ city: 'Huye Readers', joined: true, members: 5 })
    renderWithRouter(<PopularCommunities communities={[small]} onJoin={onJoin} />)

    expect(screen.getByText(/4 members/)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Join' }))
    await waitFor(() => expect(screen.getByText(/5 members/)).toBeInTheDocument())
  })

  it('optimistically toggles Join/Joined with a toast', async () => {
    const onJoin = vi.fn()
    renderWithRouter(<PopularCommunities communities={[community]} onJoin={onJoin} />)

    await userEvent.click(screen.getByRole('button', { name: 'Join' }))

    expect(success).toHaveBeenCalledWith('You joined Kigali Explorers')
    expect(onJoin).toHaveBeenCalledWith(expect.objectContaining({ id: '1', joined: true }))
    const joinedButton = await screen.findByRole('button', { name: 'Joined' })
    expect(joinedButton).toBeInTheDocument()

    await userEvent.click(joinedButton)
    const joinButton = await screen.findByRole('button', { name: 'Join' })
    expect(joinButton).toBeInTheDocument()
  })

  it('rolls the toggle back when joining fails', async () => {
    let rejectJoin
    const onJoin = vi.fn(() => new Promise((_, reject) => { rejectJoin = reject }))
    renderWithRouter(<PopularCommunities communities={[community]} onJoin={onJoin} />)

    await userEvent.click(screen.getByRole('button', { name: 'Join' }))

    expect(screen.getByRole('button', { name: 'Joined' })).toBeInTheDocument()
    await act(async () => { rejectJoin(new Error('offline')) })
    await waitFor(() => expect(screen.getByRole('button', { name: 'Join' })).toBeInTheDocument())
    expect(error).toHaveBeenCalledWith('Could not update your membership. Please try again.')
  })
})
