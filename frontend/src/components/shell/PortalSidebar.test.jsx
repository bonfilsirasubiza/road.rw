import { describe, it, expect, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import PortalSidebar from '../PortalSidebar'

const sections = [
  {
    label: 'Discover & Connect',
    items: [
      { to: '/discover', label: 'Discover', desc: 'Find people & matches', Icon: () => <svg data-testid="icon" /> },
      { to: '/introduction', label: 'Matches', desc: 'Requests sent & received', Icon: () => <svg data-testid="icon" /> },
    ],
  },
  {
    label: 'Messages',
    items: [
      { to: '/connection', label: 'Chats', desc: 'Chat, voice & video', Icon: () => <svg data-testid="icon" /> },
    ],
  },
  {
    label: 'Membership',
    items: [
      { to: '/notifications', label: 'Notifications', desc: 'Alerts & activity', Icon: () => <svg data-testid="icon" /> },
    ],
  },
]

function renderSidebar(props = {}) {
  return render(
    <MemoryRouter
      initialEntries={[props.pathname || '/discover']}
    >
      <PortalSidebar
        open={false}
        onClose={vi.fn()}
        sections={sections}
        {...props}
      />
    </MemoryRouter>,
  )
}

const linkByLabel = (label) =>
  screen.getByText(label).closest('a')

describe('PortalSidebar', () => {
  it('marks the current route as active', () => {
    renderSidebar({ pathname: '/discover' })
    expect(linkByLabel('Discover').getAttribute('aria-current')).toBe('page')
    expect(linkByLabel('Matches').getAttribute('aria-current')).toBeNull()
  })

  it('keeps a parent item active for child routes', () => {
    renderSidebar({ pathname: '/introduction/123' })
    expect(linkByLabel('Matches').getAttribute('aria-current')).toBe('page')
    expect(linkByLabel('Discover').getAttribute('aria-current')).toBeNull()
  })

  it('formats badges and caps them at 99+', () => {
    renderSidebar({ pathname: '/notifications', unread: 120, unreadMsgs: 7 })
    const notificationsBadge = screen.getByText('99+')
    expect(notificationsBadge).toBeTruthy()
    expect(notificationsBadge.parentElement.textContent).toContain('120 unread notifications')
    const chatsBadge = screen.getByText('7')
    expect(chatsBadge).toBeTruthy()
  })

  it('hides badges at zero', () => {
    renderSidebar({ pathname: '/discover', unread: 0, unreadMsgs: 0 })
    expect(screen.queryByText('99+')).toBeNull()
    expect(screen.queryByText('120 unread notifications')).toBeNull()
  })

  it('closes the drawer on Escape', () => {
    const onClose = vi.fn()
    renderSidebar({ pathname: '/discover', open: true, onClose })
    onClose.mockClear()
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('announces the drawer as a dialog when open', () => {
    renderSidebar({ pathname: '/discover', open: true })
    expect(screen.getByRole('dialog', { name: 'Navigation' })).toBeTruthy()
  })

  it('calls the collapse toggle for the collapse button', () => {
    const onToggleCollapse = vi.fn()
    renderSidebar({ pathname: '/discover', onToggleCollapse })
    fireEvent.click(screen.getByRole('button', { name: 'Collapse sidebar' }))
    expect(onToggleCollapse).toHaveBeenCalledTimes(1)
  })
})