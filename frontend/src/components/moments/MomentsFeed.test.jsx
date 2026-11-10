import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { useState } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import MomentsFeed from './MomentsFeed'

const baseProps = {
  moments: [],
  loading: false,
  error: false,
  onRetry: vi.fn(),
  onCreate: vi.fn(),
  onReact: vi.fn(),
  onToggleComments: vi.fn(),
  expandedComments: {},
  commentText: {},
  onCommentText: vi.fn(),
  onSubmitComment: vi.fn(),
  onSayHello: vi.fn(),
  onDelete: vi.fn(),
  onReport: vi.fn(),
  onBlock: vi.fn(),
}

const moment = {
  id: 'm1',
  content: 'A community walk',
  imageUrl: '',
  createdAt: new Date().toISOString(),
  author: {
    id: 'u1',
    displayName: 'Amara',
    profileImage: '',
    city: '',
    country: '',
    verified: false,
  },
  reactions: {},
  reactionCount: 0,
  myReaction: '',
  comments: [],
  isMine: false,
}

function CommentHarness() {
  const [text, setText] = useState('')
  return (
    <MomentsFeed
      {...baseProps}
      moments={[moment]}
      expandedComments={{ m1: true }}
      commentText={{ m1: text }}
      onCommentText={(_id, value) => setText(value)}
    />
  )
}

describe('MomentsFeed', () => {
  beforeEach(() => {
    window.localStorage.clear()
    vi.clearAllMocks()
  })

  it('shows the empty state and opens New Moment', () => {
    render(<MomentsFeed {...baseProps} />)

    expect(screen.getByText('No moments here yet.')).toBeInTheDocument()
    expect(screen.getByText('Be the first to share one.')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'New Moment' }))
    expect(baseProps.onCreate).toHaveBeenCalledTimes(1)
  })

  it('shows an error state with Retry', () => {
    render(<MomentsFeed {...baseProps} error />)

    expect(screen.getByRole('alert')).toHaveTextContent("We couldn't load moments. Please try again.")
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }))
    expect(baseProps.onRetry).toHaveBeenCalledTimes(1)
  })

  it('renders available chips with a single pressed choice and persists changes', () => {
    const moment = {
      id: 'm1',
      content: 'A community walk',
      imageUrl: '',
      createdAt: new Date().toISOString(),
      author: {
        id: 'u1',
        displayName: 'Amara',
        profileImage: '',
        city: '',
        country: '',
        verified: false,
      },
      reactions: {},
      reactionCount: 0,
      myReaction: '',
      comments: [],
      isMine: false,
    }
    render(<MomentsFeed {...baseProps} moments={[moment]} />)

    expect(screen.getByRole('button', { name: 'All' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Recent' })).toHaveAttribute('aria-pressed', 'false')
    expect(screen.queryByRole('button', { name: 'Following' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Nearby' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Saved' })).toHaveAttribute('aria-pressed', 'false')

    fireEvent.click(screen.getByRole('button', { name: 'Recent' }))
    expect(screen.getByRole('button', { name: 'Recent' })).toHaveAttribute('aria-pressed', 'true')
    expect(window.localStorage.getItem('portal.moments.filter')).toBe('recent')
  })

  it('clamps comment input to 280 characters and shows a counter', () => {
    render(<CommentHarness />)
    const input = screen.getByRole('textbox', { name: 'Write a comment...' })
    fireEvent.change(input, { target: { value: 'a'.repeat(300) } })

    expect(input).toHaveAttribute('maxLength', '280')
    expect(input).toHaveValue('a'.repeat(280))
    expect(screen.getByText('280 / 280')).toBeInTheDocument()
  })

  it('hides a moment and restores it with Undo', () => {
    render(<MomentsFeed {...baseProps} moments={[moment]} />)
    fireEvent.click(screen.getByRole('button', { name: 'More moment actions' }))
    fireEvent.click(screen.getByRole('button', { name: 'Hide moment' }))

    expect(screen.queryByText('A community walk')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    expect(screen.getByText('A community walk')).toBeInTheDocument()
  })

  it('closes confirmation dialogs on Escape and restores focus to the menu trigger', async () => {
    render(<MomentsFeed {...baseProps} moments={[{ ...moment, isMine: true }]} />)
    const trigger = screen.getByRole('button', { name: 'More moment actions' })
    fireEvent.click(trigger)
    fireEvent.click(screen.getByRole('button', { name: 'Delete moment' }))

    expect(screen.getByRole('alertdialog')).toBeInTheDocument()
    fireEvent.keyDown(window, { key: 'Escape' })
    await waitFor(() => expect(document.activeElement).toBe(trigger))
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  })
})
