import { describe, expect, it } from 'vitest'
import { HERO_IMAGE_LIMIT, heroSlides, resolveHeroSlides } from './heroSlides'

describe('landing hero slides', () => {
  it('ships exactly three self-hosted fallback images', () => {
    expect(HERO_IMAGE_LIMIT).toBe(3)
    expect(heroSlides).toHaveLength(3)
    for (const slide of heroSlides) {
      expect(slide.src).toMatch(/^\/assets\/images\/.+\.jpg$/)
      expect(slide.src).not.toMatch(/^https?:/)
      expect(slide.srcSet).toContain('800w')
      expect(slide.srcSet).toContain('1200w')
      expect(slide.srcSet).toContain('1600w')
    }
  })

  it('uses the CMS images in order and pairs them with CMS copy', () => {
    const slides = resolveHeroSlides(
      [
        { id: 9, imagePath: '/uploads/one.jpg', alt: 'First', caption: 'One', focalPointX: 20, focalPointY: 40 },
        { id: 8, imagePath: '/uploads/two.jpg', alt: 'Second', caption: 'Two' },
      ],
      [
        { title: 'First managed title', subtitle: 'First managed subtitle' },
        { title: 'Second managed title', subtitle: 'Second managed subtitle' },
      ],
    )

    expect(slides).toHaveLength(2)
    expect(slides[0]).toMatchObject({
      id: 'cms-hero-9',
      name: 'One',
      src: '/uploads/one.jpg',
      alt: 'First',
      headline: 'First managed title',
      text: 'First managed subtitle',
      focalPointX: 20,
      focalPointY: 40,
    })
    expect(slides[1].headline).toBe('Second managed title')
  })

  it('never renders more than three images', () => {
    const slides = resolveHeroSlides(
      Array.from({ length: 6 }, (_, index) => ({
        id: index + 1,
        imagePath: `/uploads/hero-${index + 1}.jpg`,
        alt: `Hero ${index + 1}`,
      })),
    )

    expect(slides).toHaveLength(HERO_IMAGE_LIMIT)
    expect(slides.map((slide) => slide.src)).toEqual([
      '/uploads/hero-1.jpg',
      '/uploads/hero-2.jpg',
      '/uploads/hero-3.jpg',
    ])
  })

  it('ignores malformed rows and keeps the bundled slides when nothing valid remains', () => {
    const slides = resolveHeroSlides(
      [{ id: 1, imagePath: '  ' }, { id: 2 }, { id: 3, imagePath: null }],
      [],
    )

    expect(slides).toHaveLength(3)
    expect(slides.map((slide) => slide.src)).toEqual(heroSlides.map((slide) => slide.src))
  })

  it('applies CMS copy to bundled images when only the copy is published', () => {
    const slides = resolveHeroSlides(
      [],
      [{ title: 'Managed headline', subtitle: 'Managed paragraph' }],
    )

    expect(slides).toHaveLength(3)
    expect(slides[0].headline).toBe('Managed headline')
    expect(slides[0].text).toBe('Managed paragraph')
    expect(slides[0].src).toBe(heroSlides[0].src)
  })
})
