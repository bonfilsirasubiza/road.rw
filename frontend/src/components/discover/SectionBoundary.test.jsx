import { render, screen, fireEvent } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import SectionBoundary from './SectionBoundary'

function Boom({ explode }) {
  if (explode) throw new Error('boom')
  return <p>section content</p>
}

describe('SectionBoundary', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('renders its children when they are healthy', () => {
    render(
      <SectionBoundary>
        <p>section content</p>
      </SectionBoundary>,
    )
    expect(screen.getByText('section content')).toBeInTheDocument()
  })

  it('shows a neutral retry when a child throws', () => {
    render(
      <SectionBoundary>
        <Boom explode />
      </SectionBoundary>,
    )
    expect(screen.getByRole('alert')).toBeInTheDocument()
    expect(
      screen.queryByText("That didn't work. Check your connection and try again."),
    ).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Retry/ })).toBeInTheDocument()
  })

  it('retries by remounting the children', () => {
    let shouldThrow = true
    function Maybe() {
      if (shouldThrow) throw new Error('boom')
      return <p>recovered</p>
    }
    render(
      <SectionBoundary>
        <Maybe />
      </SectionBoundary>,
    )
    expect(screen.getByRole('button', { name: /Retry/ })).toBeInTheDocument()

    shouldThrow = false
    fireEvent.click(screen.getByRole('button', { name: /Retry/ }))
    expect(screen.getByText('recovered')).toBeInTheDocument()
  })
})
