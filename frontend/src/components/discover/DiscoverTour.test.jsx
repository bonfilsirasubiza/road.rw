import { render, screen, fireEvent, cleanup } from '@testing-library/react'
import { describe, it, expect, vi, afterEach } from 'vitest'
import DiscoverTour from './DiscoverTour'

afterEach(cleanup)

describe('DiscoverTour', () => {
  it('shows the first step and steps forward', () => {
    render(<DiscoverTour open onClose={vi.fn()} onFinish={vi.fn()} />)
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(screen.getByText('Search')).toBeInTheDocument()
    expect(screen.getByText('Step 1 of 4')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Next' }))
    expect(screen.getByText('Your matches')).toBeInTheDocument()
    expect(screen.getByText('Step 2 of 4')).toBeInTheDocument()
  })

  it('finishes on the last step', () => {
    const onFinish = vi.fn()
    render(<DiscoverTour open onClose={vi.fn()} onFinish={onFinish} />)
    for (let i = 0; i < 3; i += 1) {
      fireEvent.click(screen.getByRole('button', { name: 'Next' }))
    }
    fireEvent.click(screen.getByRole('button', { name: 'Got it' }))
    expect(onFinish).toHaveBeenCalledTimes(1)
  })

  it('is skippable via the Skip button and Escape', () => {
    const onClose = vi.fn()
    render(<DiscoverTour open onClose={onClose} onFinish={vi.fn()} />)
    fireEvent.click(screen.getByRole('button', { name: 'Skip' }))
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(onClose).toHaveBeenCalledTimes(2)
  })

  it('renders a dismissible list on phones', () => {
    const original = window.matchMedia
    window.matchMedia = vi.fn().mockImplementation((query) => ({
      matches: query.includes('max-width'),
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }))
    const onFinish = vi.fn()
    render(<DiscoverTour open onClose={vi.fn()} onFinish={onFinish} />)
    expect(screen.getByText('Quick actions')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Got it' }))
    expect(onFinish).toHaveBeenCalledTimes(1)
    window.matchMedia = original
  })
})
