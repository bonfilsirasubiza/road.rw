import { describe, it, expect, vi, beforeEach } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import ConversationList from './ConversationList'

const now = new Date('2024-06-01T10:00:00Z').toISOString()

const baseConnections = [
  { connectionId: 'c1', otherUser: { id: 'u1', displayName: 'Amina', username: 'amina' } },
  { connectionId: 'c2', otherUser: { id: 'u2', displayName: 'Bilal', username: 'bilal' } },
]

const baseSummaries = {
  c1: { online: true, lastMessage: { id: 'm1', senderId: 'u1', content: 'Hello there', createdAt: now } },
  c2: { lastMessage: { id: 'm2', senderId: 'me', attachmentUrl: '/uploads/v.m4a', attachmentName: 'v.m4a', attachmentMimeType: 'audio/mp4', attachmentDurationSec: 14, createdAt: now } },
}

function renderList(props = {}) {
  return render(
    <ConversationList
      connections={baseConnections}
      summaries={baseSummaries}
      unreadMap={{ c1: 3 }}
      typingMap={{}}
      recordingMap={{}}
      onlineUsers={{}}
      myId="me"
      loading={false}
      {...props}
    />,
  )
}

beforeEach(() => {
  localStorage.clear()
})

describe('ConversationList', () => {
  it('renders names and preview formats with a You: prefix', () => {
    renderList()
    expect(screen.getByText('Amina')).toBeInTheDocument()
    expect(screen.getByText('Hello there')).toBeInTheDocument()
    expect(screen.getByText('You: Voice message · 0:14')).toBeInTheDocument()
  })

  it('shows the unread count pill', () => {
    renderList()
    expect(screen.getByText('3', { selector: '[data-testid="unread-badge"]' })).toBeInTheDocument()
  })

  it('restores the last-used tab from localStorage and persists tab changes', () => {
    localStorage.setItem('portal.chat.listTab', 'unread')
    renderList()
    const unreadChip = screen.getByRole('button', { name: /Unread/ })
    expect(unreadChip).toHaveAttribute('aria-pressed', 'true')

    fireEvent.click(screen.getByRole('button', { name: /^All/ }))
    expect(localStorage.getItem('portal.chat.listTab')).toBe('all')
  })

  it('moves focus between rows with arrow keys', () => {
    renderList()
    const first = screen.getByText('Amina').closest('button')
    const second = screen.getByText('Bilal').closest('button')
    first.focus()
    fireEvent.keyDown(first, { key: 'ArrowDown' })
    expect(document.activeElement).toBe(second)
    fireEvent.keyDown(second, { key: 'ArrowUp' })
    expect(document.activeElement).toBe(first)
  })

  it('mutes a conversation from the row menu and persists it', () => {
    renderList()
    fireEvent.click(screen.getByLabelText('Conversation actions for Amina'))
    fireEvent.click(screen.getByRole('menuitem', { name: /Mute/ }))
    expect(screen.getByLabelText('Muted')).toBeInTheDocument()
    expect(JSON.parse(localStorage.getItem('portal.chat.muted'))).toContain('c1')
  })

  it('shows the empty state with a Find people action', () => {
    const onFindPeople = vi.fn()
    renderList({ connections: [], pendingIntros: [], onFindPeople })
    expect(screen.getByText('No conversations yet.')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Find people' }))
    expect(onFindPeople).toHaveBeenCalled()
  })

  it('shows requests and the empty requests state', () => {
    const { rerender } = renderList({ pendingIntros: [] })
    fireEvent.click(screen.getByRole('button', { name: /Requests/ }))
    expect(screen.getByText('No new requests.')).toBeInTheDocument()

    rerender(
      <ConversationList
        connections={baseConnections}
        summaries={baseSummaries}
        unreadMap={{}}
        typingMap={{}}
        recordingMap={{}}
        onlineUsers={{}}
        myId="me"
        loading={false}
        pendingIntros={[{ id: 'r1', recipientName: 'Chidi', recipientProfileImage: null }]}
      />,
    )
    expect(screen.getByText('Chidi')).toBeInTheDocument()
  })
})
