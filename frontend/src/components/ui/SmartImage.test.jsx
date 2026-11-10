import { describe, it, expect } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import SmartImage from './SmartImage'

describe('SmartImage', () => {
  it('builds the image url and srcset from an id', () => {
    render(<SmartImage id="1522202176988-66273c2fd55f" w={640} h={400} alt="Team" />)
    const img = screen.getByRole('img', { name: 'Team' })
    expect(img).toHaveAttribute('src', expect.stringContaining('/photo-1522202176988-66273c2fd55f?'))
    expect(img).toHaveAttribute('srcset', expect.stringContaining(' 2x'))
    expect(img).toHaveAttribute('loading', 'lazy')
  })

  it('uses an eager load for priority images', () => {
    render(<SmartImage id="1522202176988-66273c2fd55f" alt="Team" priority />)
    expect(screen.getByRole('img', { name: 'Team' })).toHaveAttribute('loading', 'eager')
  })

  it('retries the network once, then falls back to a place tile', () => {
    render(<SmartImage id="a" fallbackId="b" alt="Poster" w={4} h={3} />)
    const img = screen.getByRole('img', { name: 'Poster' })

    fireEvent.error(img)
    const retry = screen.getByRole('img', { name: 'Poster' })
    expect(retry).toHaveAttribute('src', expect.stringContaining('/photo-b?'))

    fireEvent.error(retry)
    expect(screen.getByRole('img', { name: 'Image unavailable' })).toBeTruthy()
  })

  it('shows initials instead of a tile for people', () => {
    render(<SmartImage id="bad" alt="Member" kind="person" name="Aline U." w={4} h={4} />)
    fireEvent.error(screen.getByRole('img', { name: 'Member' }))
    const fallback = screen.getByRole('img', { name: 'Aline U. (no photo)' })
    expect(fallback.textContent).toBe('AU')
  })

  it('allows a raw src to pass through untouched', () => {
    render(<SmartImage src="/assets/images/avatar.jpg" alt="Local" />)
    expect(screen.getByRole('img', { name: 'Local' })).toHaveAttribute('src', '/assets/images/avatar.jpg')
    expect(screen.getByRole('img', { name: 'Local' })).not.toHaveAttribute('srcset')
  })
})