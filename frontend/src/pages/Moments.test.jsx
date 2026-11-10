import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { MomentsStepOneIntro } from './Moments'

describe('Moments step one intro', () => {
  it('hides the shared count while it is unknown', () => {
    render(<MomentsStepOneIntro count={null} firstName="Amara" onCreate={vi.fn()} />)

    expect(screen.queryByText(/MOMENTS (STEP|PART)/)).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Share real moments, connect authentically' })).toBeInTheDocument()
    expect(screen.queryByText(/MOMENTS SHARED BY THE COMMUNITY/)).not.toBeInTheDocument()
  })

  it('shows a known zero count', () => {
    render(<MomentsStepOneIntro count={0} firstName="Amara" onCreate={vi.fn()} />)

    expect(screen.getByText('0 MOMENTS SHARED BY THE COMMUNITY')).toBeInTheDocument()
  })

  it('opens the existing create flow from the new moment, share prompt, photo and video actions', () => {
    const onCreate = vi.fn()
    render(<MomentsStepOneIntro count={2} firstName="Amara" onCreate={onCreate} />)

    expect(screen.getByText('2 MOMENTS SHARED BY THE COMMUNITY')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'What moment would you like to share, Amara?' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'New Moment' }))
    fireEvent.click(screen.getByRole('button', { name: 'What moment would you like to share, Amara?' }))
    fireEvent.click(screen.getByRole('button', { name: 'Photo' }))
    fireEvent.click(screen.getByRole('button', { name: 'Video' }))

    expect(onCreate).toHaveBeenCalledTimes(4)
  })
})
