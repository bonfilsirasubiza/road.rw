import { render, cleanup } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

const success = vi.fn()
vi.mock('../../context/ToastContext', () => ({
  useToast: () => ({ success, error: vi.fn(), info: vi.fn(), loading: vi.fn(), dismiss: vi.fn() }),
}))

import { discoverCopy } from '../../content/discoverCopy'
import MilestoneWatcher from './MilestoneWatcher'

beforeEach(() => {
  localStorage.clear()
  success.mockClear()
})

afterEach(cleanup)

describe('MilestoneWatcher', () => {
  it('celebrates a milestone once and never again', () => {
    const { rerender } = render(
      <MilestoneWatcher profileCompletion={100} photoCount={1} storyCount={0} helloSent={false} level={0} />,
    )

    const shown = success.mock.calls.map((c) => c[0])
    expect(shown).toEqual([discoverCopy.milestones.firstPhoto, discoverCopy.milestones.profileComplete])

    rerender(
      <MilestoneWatcher profileCompletion={100} photoCount={1} storyCount={0} helloSent={false} level={0} />,
    )
    expect(success).toHaveBeenCalledTimes(2)
  })

  it('stays quiet on a later mount for milestones already shown', () => {
    const first = render(<MilestoneWatcher profileCompletion={0} photoCount={1} level={0} />)
    expect(success).toHaveBeenCalledTimes(1)
    first.unmount()

    render(<MilestoneWatcher profileCompletion={0} photoCount={1} level={0} />)
    expect(success).toHaveBeenCalledTimes(1)
  })

  it('celebrates a rewards level up only when the level rises', () => {
    const { rerender } = render(<MilestoneWatcher profileCompletion={0} photoCount={0} level={2} />)
    expect(success).toHaveBeenCalledWith(discoverCopy.milestones.levelUp)

    rerender(<MilestoneWatcher profileCompletion={0} photoCount={0} level={2} />)
    rerender(<MilestoneWatcher profileCompletion={0} photoCount={0} level={1} />)
    expect(success).toHaveBeenCalledTimes(1)
  })
})
