import { describe, it, expect } from 'vitest'
import {
  HERO_IMAGES,
  PROMO_IMAGE,
  COVER_FALLBACK,
  AVATAR_FALLBACK,
  heroImageAt,
  coverFor,
  memberPhoto,
  initialsFor,
  resolveMediaUrl,
  SLOTS,
  imageUrl,
  imageSrcset,
  slotImage,
  slotSrcset,
} from './images'
import { creditFor } from './image-credits'

const ID_PATTERN = /^[a-zA-Z0-9_-]+$/

function allSlotImages() {
  const ids = []
  const collect = (entry) => {
    if (Array.isArray(entry)) {
      entry.forEach(collect)
      return
    }
    if (entry && typeof entry === 'object') {
      if (entry.id) ids.push(entry.id)
      if (entry.fallbackId) ids.push(entry.fallbackId)
    }
  }
  collect(SLOTS.hero)
  Object.values(SLOTS.interest).forEach(collect)
  Object.values(SLOTS.community).forEach(collect)
  Object.values(SLOTS.activity).forEach(collect)
  collect(SLOTS.promo)
  collect(SLOTS.closing)
  collect(SLOTS.storyFallback)
  collect(SLOTS.mockMembers)
  return [...new Set(ids)]
}

describe('config/images (unsplash slots)', () => {
  it('keeps every legacy export working', () => {
    expect(HERO_IMAGES.length).toBeGreaterThan(0)
    expect(PROMO_IMAGE).toMatch(/^\/assets\/images\//)
    expect(COVER_FALLBACK).toMatch(/^\/assets\/images\//)
    expect(AVATAR_FALLBACK).toMatch(/^\/assets\/images\//)
    expect(HERO_IMAGES).toContain(heroImageAt(0))
    expect(heroImageAt(3)).toBe(heroImageAt(3 + HERO_IMAGES.length))
    expect(coverFor(null)).toBe(COVER_FALLBACK)
    expect(memberPhoto({})).toBeDefined()
    expect(initialsFor('Amelie Niyonzima')).toBe('AN')
    expect(initialsFor('john')).toBe('JO')
    expect(initialsFor('')).toBe('?')
  })

  it('defines every section the page needs', () => {
    expect(SLOTS.hero).toHaveLength(4)
    expect(Object.keys(SLOTS.interest).sort()).toEqual(['books', 'food', 'music', 'sports', 'tech', 'travel'])
    expect(Object.keys(SLOTS.community).sort()).toEqual(['books', 'music', 'tech', 'travel'])
    expect(Object.keys(SLOTS.activity).sort()).toEqual(['cityTour', 'hiking', 'networking', 'wellness'])
    expect(SLOTS.promo.id).toBeTruthy()
    expect(SLOTS.closing.id).toBeTruthy()
    expect(SLOTS.storyFallback.length).toBeGreaterThanOrEqual(3)
    expect(SLOTS.mockMembers.length).toBeGreaterThanOrEqual(3)
  })

  it('every slot id and fallback looks like a real unsplash id', () => {
    const ids = allSlotImages()
    expect(ids.length).toBeGreaterThan(20)
    ids.forEach((id) => {
      expect(id).toMatch(ID_PATTERN)
      expect(String(id).length).toBeGreaterThanOrEqual(8)
    })
  })

  it('gives a 1x/2x srcset with double width on the retina copy', () => {
    const srcset = imageSrcset('1522202176988-66273c2fd55f', { w: 640, h: 400 })
    const [one, two] = srcset.split(', ')
    expect(one).toMatch(/w=640&h=400/)
    expect(one).toMatch(/ 1x$/)
    expect(two).toMatch(/w=1280&h=800/)
    expect(two).toMatch(/ 2x$/)
  })

  it('imageUrl builds the canonical unsplash shape', () => {
    const url = imageUrl('1522202176988-66273c2fd55f', { w: 800, h: 560 })
    expect(url).toMatch(/^https:\/\/images\.unsplash\.com\/photo-1522202176988-66273c2fd55f\?/)
    expect(url).toContain('auto=format')
    expect(url).toContain('fit=crop')
    expect(url).toContain('w=800')
    expect(url).toContain('h=560')
    expect(url).toContain('q=75')
  })

  it('slot helpers resolve from a slot entry', () => {
    const slot = SLOTS.interest.travel
    expect(slotImage(slot, { w: 640, h: 400 })).toContain(`photo-${slot.id}`)
    expect(slotSrcset(slot, { w: 320, h: 200 })).toContain('w=640')
  })

  it('every used photo has a credit entry', () => {
    allSlotImages().forEach((id) => {
      const credit = creditFor(id)
      expect(credit, `missing credit for ${id}`).toBeTruthy()
      expect(credit.name).toBeTruthy()
    })
  })

  it('mock portrait pools reuse credited ids', () => {
    SLOTS.mockMembers.forEach((id) => expect(creditFor(id)).toBeTruthy())
    expect(new Set(SLOTS.storyFallback).size).toBe(SLOTS.storyFallback.length)
  })

  it('resolveMediaUrl passes absolute urls and normalises stored paths', () => {
    expect(resolveMediaUrl('')).toBe('')
    expect(resolveMediaUrl(null)).toBe('')
    expect(resolveMediaUrl(undefined)).toBe('')
    expect(resolveMediaUrl('https://images.unsplash.com/photo-x.jpg')).toBe(
      'https://images.unsplash.com/photo-x.jpg',
    )
    expect(resolveMediaUrl('data:image/png;base64,AAA')).toBe('data:image/png;base64,AAA')
    expect(resolveMediaUrl('/uploads/profile/abc.jpg')).toBe('/uploads/profile/abc.jpg')
    expect(resolveMediaUrl('uploads/profile/abc.jpg')).toBe('/uploads/profile/abc.jpg')
  })
})