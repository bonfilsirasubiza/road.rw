import { render, screen, fireEvent } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import Avatar from './Avatar'

describe('Avatar', () => {
  it('renders the photo when one is provided', () => {
    render(<Avatar name="Amara Okafor" src="/uploads/profile/amara.jpg" />)
    expect(screen.getByRole('img', { name: 'Amara Okafor' })).toHaveAttribute(
      'src',
      '/uploads/profile/amara.jpg',
    )
  })

  it('falls back to the initials avatar once the image fails', () => {
    render(<Avatar name="Amara Okafor" src="/uploads/profile/missing.jpg" />)
    fireEvent.error(screen.getByRole('img', { name: 'Amara Okafor' }))
    expect(screen.getByRole('img', { name: 'Amara Okafor (no photo)' })).toHaveTextContent('AO')
  })

  it('shows initials directly when there is no source', () => {
    render(<Avatar name="Leo Martinez" />)
    expect(screen.getByRole('img', { name: 'Leo Martinez (no photo)' })).toHaveTextContent('LM')
  })
})
