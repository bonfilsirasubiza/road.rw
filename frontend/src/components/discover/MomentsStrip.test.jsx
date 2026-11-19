import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, it, expect, vi, beforeEach, beforeAll } from 'vitest'
import MomentsStrip from './MomentsStrip'

const renderStrip = (ui) => render(<MemoryRouter>{ui}</MemoryRouter>)

const GROUPS = [
  {
    userId: 'u1',
    name: 'Amara',
    avatarUrl: '',
    seen: false,
    items: [{ id: 'i1', content: 'Sunset walk', mediaUrl: '/assets/images/x.jpg', createdAt: new Date().toISOString() }],
  },
  {
    userId: 'u2',
    name: 'Leo',
    avatarUrl: '',
    seen: true,
    items: [{ id: 'i2', content: 'Market day', mediaUrl: '/assets/images/y.jpg', createdAt: new Date().toISOString() }],
  },
]

describe('MomentsStrip', () => {
  beforeAll(async () => {
    await import('./MomentViewer')
  })

  beforeEach(() => {
    window.localStorage.clear()
  })

  it('renders the header and fires the Add Story action', () => {
    const onAddStory = vi.fn()
    renderStrip(<MomentsStrip groups={GROUPS} onAddStory={onAddStory} />)
    expect(screen.getByRole('heading', { name: 'Stories' })).toBeInTheDocument()
    expect(screen.getByText('Moments from the community')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Add to your story' }))
    expect(onAddStory).toHaveBeenCalledTimes(1)
  })

  it('renders one ring per group, labelled with the member name', () => {
    renderStrip(<MomentsStrip groups={GROUPS} />)
    expect(screen.getByRole('button', { name: 'Open story by Amara' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Open story by Leo' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /View All/ })).toHaveAttribute('href', '/moments')
  })

  it('shows the honest empty state with the one action', () => {
    renderStrip(<MomentsStrip groups={[]} />)
    expect(screen.getByText('Be the first to share a moment today.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Add to your story' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Open story/ })).not.toBeInTheDocument()
  })

  it('survives a null feed instead of crashing', () => {
    renderStrip(<MomentsStrip groups={null} />)
    expect(screen.getByText('Be the first to share a moment today.')).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('shows loading placeholders instead of rings', () => {
    renderStrip(<MomentsStrip groups={[]} loading />)
    expect(screen.getByRole('status', { name: 'Loading moments' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Add to your story' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Open story/ })).not.toBeInTheDocument()
  })

  it('opens the lazy viewer on tap and closes it again', async () => {
    renderStrip(<MomentsStrip groups={GROUPS} />)
    fireEvent.click(screen.getByRole('button', { name: 'Open story by Amara' }))
    const dialog = await screen.findByRole('dialog', {}, { timeout: 10000 })
    expect(dialog).toHaveAccessibleName('Story 1 of 2')
    fireEvent.click(screen.getAllByRole('button', { name: 'Close' })[0])
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
      expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Open story by Amara' }))
    })
  })

  it('marks the group seen and persists it after its last item', async () => {
    renderStrip(<MomentsStrip groups={GROUPS} />)
    fireEvent.click(screen.getByRole('button', { name: 'Open story by Amara' }))
    await screen.findByRole('dialog')
    fireEvent.keyDown(window, { key: 'ArrowRight' })

    await waitFor(() => {
      expect(JSON.parse(window.localStorage.getItem('portal.moments.seen'))).toContain('u1')
    })
    const seenRing = screen.getByRole('button', { name: 'Open story by Amara' })
      .querySelector('span[class*="h-[56px]"]')
    expect(seenRing).toHaveClass('border-slate-300')
  })
})
