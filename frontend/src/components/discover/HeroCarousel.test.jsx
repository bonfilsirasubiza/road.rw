import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { SLOTS } from '../../config/images'
import HeroCarousel from './HeroCarousel'

describe('HeroCarousel', () => {
  it('renders the hero copy and a live match chip', () => {
    render(<HeroCarousel matchCount={3} />)
    expect(screen.getByRole('heading', { name: 'Real People. Real Connections.' })).toBeTruthy()
    expect(screen.getByText('3 people are a great match for you')).toBeTruthy()
  })

  it('renders every curated hero slide with eager loading on the first', () => {
    const { container } = render(<HeroCarousel matchCount={0} />)
    const images = container.querySelectorAll('img')
    expect(images.length).toBe(SLOTS.hero.length)
    expect(images[0]).toHaveAttribute('loading', 'eager')
  })

  it('offers prev/next controls and one dot per slide', () => {
    render(<HeroCarousel matchCount={0} />)
    expect(screen.getByRole('button', { name: 'Previous image' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Next image' })).toBeTruthy()
    expect(screen.getAllByRole('tab')).toHaveLength(SLOTS.hero.length)
  })

  it('advances the active slide when Next is pressed', () => {
    render(<HeroCarousel matchCount={0} />)
    const tabs = screen.getAllByRole('tab')
    expect(tabs[0]).toHaveAttribute('aria-selected', 'true')
    fireEvent.click(screen.getByRole('button', { name: 'Next image' }))
    expect(screen.getAllByRole('tab')[1]).toHaveAttribute('aria-selected', 'true')
    expect(screen.getAllByRole('tab')[0]).toHaveAttribute('aria-selected', 'false')
  })

  it('wraps around the slide list', () => {
    render(<HeroCarousel matchCount={0} />)
    fireEvent.click(screen.getByRole('button', { name: 'Previous image' }))
    const tabs = screen.getAllByRole('tab')
    expect(tabs[tabs.length - 1]).toHaveAttribute('aria-selected', 'true')
  })

  it('shows the like budget pill when like status is known', () => {
    render(<HeroCarousel matchCount={0} likeStatus={{ remaining: 5, price: 200 }} />)
    expect(screen.getByText('5 free likes')).toBeTruthy()
  })

  it('shows unlimited likes when the plan is unlimited', () => {
    render(<HeroCarousel matchCount={0} likeStatus={{ unlimited: true }} />)
    expect(screen.getByText('Unlimited likes')).toBeTruthy()
  })

  it('fires onExplore from the CTA', () => {
    const onExplore = vi.fn()
    render(<HeroCarousel matchCount={0} onExplore={onExplore} />)
    fireEvent.click(screen.getByRole('button', { name: 'Explore Now' }))
    expect(onExplore).toHaveBeenCalledTimes(1)
  })
})