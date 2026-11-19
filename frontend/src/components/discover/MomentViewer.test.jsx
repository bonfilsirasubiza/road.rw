import { render, screen, fireEvent, act } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import MomentViewer from './MomentViewer'

const groups = [
  {
    userId: 'u1',
    name: 'Amara',
    avatarUrl: '',
    seen: false,
    items: [
      {
        id: 'i1',
        content: 'Sunset walk in Kigali',
        mediaUrl: '/assets/images/1511632765486-a01980e01a18.jpg',
        createdAt: new Date(Date.now() - 5 * 60_000).toISOString(),
      },
    ],
  },
  {
    userId: 'u2',
    name: 'Leo',
    avatarUrl: '',
    seen: false,
    items: [
      {
        id: 'i2',
        content: 'Market day in Nairobi',
        mediaUrl: '/assets/images/1521737604893-d14cc237f11d.jpg',
        createdAt: new Date(Date.now() - 40 * 60_000).toISOString(),
      },
    ],
  },
]

describe('MomentViewer', () => {
  it('shows the current story with author, caption, time and a functional reply', () => {
    render(<MomentViewer groups={groups} startIndex={0} />)
    expect(screen.getByRole('dialog')).toHaveAccessibleName('Story 1 of 2')
    expect(screen.getByText('Sunset walk in Kigali')).toBeInTheDocument()
    expect(screen.getByText('Amara')).toBeInTheDocument()
    const recent = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' }).format(-5, 'minute')
    expect(screen.getByText(recent)).toBeInTheDocument()
    const reply = screen.getByPlaceholderText('Send a reply…')
    expect(reply).toBeEnabled()
    expect(screen.getByRole('button', { name: 'Send reply' })).toBeDisabled()
    fireEvent.change(reply, { target: { value: 'Looks beautiful' } })
    expect(screen.getByRole('button', { name: 'Send reply' })).toBeEnabled()
  })

  it('navigates with the arrow keys and the chevron buttons', () => {
    render(<MomentViewer groups={groups} startIndex={0} />)
    fireEvent.keyDown(window, { key: 'ArrowRight' })
    expect(screen.getByText('Market day in Nairobi')).toBeInTheDocument()
    fireEvent.keyDown(window, { key: 'ArrowLeft' })
    expect(screen.getByText('Sunset walk in Kigali')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Next moment' }))
    expect(screen.getByText('Market day in Nairobi')).toBeInTheDocument()
  })

  it('closes on Escape and on the close button', () => {
    const onClose = vi.fn()
    render(<MomentViewer groups={groups} startIndex={0} onClose={onClose} />)
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(onClose).toHaveBeenCalledTimes(1)
    fireEvent.click(screen.getAllByRole('button', { name: 'Close' })[1])
    expect(onClose).toHaveBeenCalledTimes(2)
  })

  it('toggles pause with Space and the pause button', () => {
    render(<MomentViewer groups={groups} startIndex={0} />)
    const pause = screen.getByRole('button', { name: 'Pause' })
    expect(pause).toHaveAttribute('aria-pressed', 'false')
    fireEvent.keyDown(window, { key: ' ' })
    const play = screen.getByRole('button', { name: 'Play' })
    expect(play).toHaveAttribute('aria-pressed', 'true')
    fireEvent.click(play)
    expect(screen.getByRole('button', { name: 'Pause' })).toHaveAttribute('aria-pressed', 'false')
  })

  it('advances after the image duration and marks the group seen', () => {
    vi.useFakeTimers()
    try {
      const onSeen = vi.fn()
      render(<MomentViewer groups={groups} startIndex={0} onSeen={onSeen} onClose={vi.fn()} />)
      expect(screen.getByText('Sunset walk in Kigali')).toBeInTheDocument()
      act(() => {
        vi.advanceTimersByTime(5100)
      })
      expect(onSeen).toHaveBeenCalledWith('u1')
      expect(screen.getByText('Market day in Nairobi')).toBeInTheDocument()
    } finally {
      vi.useRealTimers()
    }
  })

  it('holds the clock while paused and resumes after', () => {
    vi.useFakeTimers()
    try {
      const onSeen = vi.fn()
      const onClose = vi.fn()
      render(<MomentViewer groups={[groups[0]]} startIndex={0} onSeen={onSeen} onClose={onClose} />)
      fireEvent.click(screen.getByRole('button', { name: 'Pause' }))
      act(() => {
        vi.advanceTimersByTime(6000)
      })
      expect(onClose).not.toHaveBeenCalled()
      fireEvent.click(screen.getByRole('button', { name: 'Play' }))
      act(() => {
        vi.advanceTimersByTime(6000)
      })
      expect(onSeen).toHaveBeenCalledWith('u1')
      expect(onClose).toHaveBeenCalled()
    } finally {
      vi.useRealTimers()
    }
  })

  it('pauses playback while the pointer is held over the media', () => {
    vi.useFakeTimers()
    try {
      const onClose = vi.fn()
      render(<MomentViewer groups={[groups[0]]} onClose={onClose} />)
      const media = document.querySelector('[class*="aspect-[9/16]"]')
      fireEvent.pointerEnter(media, { pointerType: 'mouse' })
      act(() => {
        vi.advanceTimersByTime(6000)
      })
      expect(onClose).not.toHaveBeenCalled()

      fireEvent.pointerLeave(media, { pointerType: 'mouse' })
      act(() => {
        vi.advanceTimersByTime(5100)
      })
      expect(onClose).toHaveBeenCalled()
    } finally {
      vi.useRealTimers()
    }
  })

  it('pauses during a press-and-hold and resumes when released', () => {
    vi.useFakeTimers()
    try {
      const onClose = vi.fn()
      render(<MomentViewer groups={[groups[0]]} onClose={onClose} />)
      const media = document.querySelector('[class*="aspect-[9/16]"]')
      fireEvent.pointerDown(media)
      act(() => {
        vi.advanceTimersByTime(200)
      })
      act(() => {
        vi.advanceTimersByTime(6000)
      })
      expect(onClose).not.toHaveBeenCalled()

      fireEvent.pointerUp(media)
      act(() => {
        vi.advanceTimersByTime(5100)
      })
      expect(onClose).toHaveBeenCalled()
    } finally {
      vi.useRealTimers()
    }
  })

  it('renders nothing when there is no story to show', () => {
    const { container } = render(<MomentViewer groups={[]} />)
    expect(container).toBeEmptyDOMElement()
  })
})
