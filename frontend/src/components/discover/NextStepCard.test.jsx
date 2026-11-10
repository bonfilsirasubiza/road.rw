import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import NextStepCard from './NextStepCard'

const renderCard = (props = {}) =>
  render(
    <MemoryRouter>
      <NextStepCard {...props} />
    </MemoryRouter>,
  )

describe('NextStepCard', () => {
  it('renders the new-member checklist and primary CTA', () => {
    renderCard({ journey: 'new', firstName: 'Aline' })
    expect(screen.getByRole('heading', { name: "Let's set you up, Aline" })).toBeTruthy()
    expect(screen.getByRole('link', { name: /Add a photo/ })).toHaveAttribute('href', '/profile')
    expect(screen.getByRole('link', { name: /Choose interests/ })).toHaveAttribute(
      'href',
      '/preferences',
    )
    expect(screen.getByRole('button', { name: 'Say hello to one person' })).toBeTruthy()
    expect(screen.getByRole('link', { name: /Complete my profile/ })).toHaveAttribute(
      'href',
      '/profile',
    )
  })

  it('folds the match count into the ready title', () => {
    renderCard({ journey: 'ready', count: 4 })
    expect(
      screen.getByRole('heading', { name: 'You have 4 great matches. Say hello to one today.' }),
    ).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Say hello' })).toBeTruthy()
  })

  it('names the replier on an active conversation', () => {
    renderCard({ journey: 'active', replierName: 'George' })
    expect(
      screen.getByRole('heading', { name: 'George replied. Continue the conversation.' }),
    ).toBeTruthy()
    expect(screen.getByRole('link', { name: /Continue the conversation/ })).toHaveAttribute(
      'href',
      '/connection',
    )
  })

  it('falls back to the no-name active headline', () => {
    renderCard({ journey: 'active' })
    expect(
      screen.getByRole('heading', { name: 'A conversation is waiting. Continue it.' }),
    ).toBeTruthy()
  })

  it('greets returning members and points them back in', () => {
    renderCard({ journey: 'returning', firstName: 'Mara' })
    expect(
      screen.getByRole('heading', {
        name: 'Welcome back, Mara. Here is what is new since your last visit.',
      }),
    ).toBeTruthy()
    expect(screen.getByRole('button', { name: 'See what is new' })).toBeTruthy()
  })

  it('shows tune-up pills when the feed is empty', () => {
    renderCard({ journey: 'noMatches' })
    expect(screen.getByRole('link', { name: 'Add photos' })).toHaveAttribute('href', '/profile')
    expect(screen.getByRole('link', { name: 'Widen distance' })).toHaveAttribute(
      'href',
      '/preferences',
    )
    expect(screen.getByRole('link', { name: 'Update preferences' })).toHaveAttribute(
      'href',
      '/preferences',
    )
  })

  it('fires the say-hello callback from the checklist and the CTA', () => {
    const onSayHello = vi.fn()
    renderCard({ journey: 'new', onSayHello })
    fireEvent.click(screen.getByRole('button', { name: 'Say hello to one person' }))
    expect(onSayHello).toHaveBeenCalledTimes(1)
  })

  it('fires onDismiss from the close button', () => {
    const onDismiss = vi.fn()
    renderCard({ journey: 'ready', onDismiss })
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }))
    expect(onDismiss).toHaveBeenCalledTimes(1)
  })
})