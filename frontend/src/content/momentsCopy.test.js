import { describe, expect, it } from 'vitest'
import { fill, momentsCopy } from './momentsCopy'

describe('moments copy interpolation', () => {
  it('fills firstName and the real moment count', () => {
    expect(fill(momentsCopy.sharePrompt, { firstName: 'Amara' })).toBe(
      'What moment would you like to share, Amara?',
    )
    expect(fill(momentsCopy.communityCount, { n: 12 })).toBe(
      '12 MOMENTS SHARED BY THE COMMUNITY',
    )
  })

  it('leaves a placeholder intact when its value is unavailable', () => {
    expect(fill(momentsCopy.sharePrompt)).toBe(
      'What moment would you like to share, {firstName}?',
    )
  })
})
