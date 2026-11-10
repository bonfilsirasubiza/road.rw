import { test, expect } from '@playwright/test'
import { mockPortalSocket } from './helpers/mockSocket'

/**
 * Measured acceptance for Discover (Section 3).
 *
 * Every claim is read from a real browser: slide counts, card counts and column
 * counts from the DOM, sizes from bounding boxes, colours from computed styles.
 * APIs are stubbed so the page renders a deterministic, full set of sections.
 */

const MEMBER = {
  id: 'e2e-member',
  username: 'e2e',
  displayName: 'E2E Member',
  email: 'e2e@example.com',
  role: 'USER',
  accountType: 'MEMBER',
  profileCompleted: true,
}

const MEMBER_PHOTO = 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=500&h=625&q=75'

const CANDIDATES = Array.from({ length: 6 }).map((_, i) => ({
  id: `cand-${i + 1}`,
  displayName: `Candidate ${i + 1}`,
  age: 24 + i,
  city: 'Kigali',
  country: 'Rwanda',
  compatibilityPercentage: 72 + i * 3,
  interests: ['Travel', 'Music', i % 2 ? 'Food' : 'Tech'],
  blueTick: i % 2 === 0,
  online: i % 3 === 0,
  hasStory: i < 3,
  interactionStatus: 'NONE',
  profileImage: MEMBER_PHOTO,
}))

const HUBS = ['Kigali', 'Huye', 'Musanze', 'Rubavu', 'Nairobi', 'Kampala'].map((name, i) => ({
  id: `hub-${i + 1}`,
  name,
  people: 1200 + i * 400,
  events: 3 + i,
  experiences: 2 + i,
  businesses: i,
  rewardPoints: 20 + i,
  joined: false,
}))

const ISO = (daysAhead) => new Date(Date.now() + daysAhead * 864e5).toISOString()
const LISTINGS = Array.from({ length: 6 }).map((_, i) => ({
  id: `act-${i + 1}`,
  title: `Activity ${i + 1}`,
  locationName: 'Kigali',
  city: 'Kigali',
  price: i % 2 === 0 ? 0 : 3000,
  currency: 'RWF',
  slots: [{ startTime: ISO(i + 1), endTime: ISO(i + 1), locked: false }],
  goingCount: 10 + i,
}))

const MOMENTS = Array.from({ length: 4 }).map((_, i) => ({
  id: `mom-${i + 1}`,
  content: `Moment ${i + 1}`,
  imageUrl: '',
  createdAt: new Date().toISOString(),
  author: { id: `u-${i + 1}`, displayName: `Author ${i + 1}`, profileImage: '' },
}))

async function authAs(page) {
  await mockPortalSocket(page)
  await page.addInitScript((user) => {
    localStorage.setItem('roadnet_token', 'e2e-token')
    localStorage.setItem('roadnet_user', JSON.stringify(user))
    localStorage.setItem('portal.sidebar.collapsed', 'expanded')
    localStorage.setItem('portal.tour.seen', '1')
  }, MEMBER)

  await page.route(
    (url) => url.pathname.startsWith('/api/'),
    (route) => {
      const path = new URL(route.request().url()).pathname
      if (path === '/api/me') return route.fulfill({ json: MEMBER })
      if (path === '/api/discover/profile-score') return route.fulfill({ json: { maximumAchievable: 80 } })
      if (path === '/api/discover') return route.fulfill({ json: { candidates: CANDIDATES, totalElements: CANDIDATES.length } })
      if (path === '/api/cities/hubs') return route.fulfill({ json: HUBS })
      if (path === '/api/listings') return route.fulfill({ json: LISTINGS })
      if (path === '/api/moments') return route.fulfill({ json: { moments: MOMENTS } })
      if (path === '/api/friends/overview') return route.fulfill({ json: { friends: [] } })
      if (path === '/api/rewards') return route.fulfill({ json: { pointsBalance: 0, roadStatus: { level: 1, nextThreshold: 100 }, walletBalance: 0, currency: 'RWF' } })
      if (path === '/api/landing') return route.fulfill({ json: { stats: {} } })
      return route.fulfill({ json: {} })
    },
  )
}

async function purpleCount(page) {
  return page.evaluate(() => {
    const hueOf = (rgb) => {
      const m = rgb.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/)
      if (!m) return null
      const [r, g, b] = [m[1], m[2], m[3]].map(Number)
      const max = Math.max(r, g, b)
      const min = Math.min(r, g, b)
      if (max === min) return null
      const d = max - min
      // Near-neutral greys with a tiny channel cast must not be read as purple.
      if (d < 24) return null
      const l = (max + min) / 2 / 255
      const s = l > 0.5 ? d / (2 - max / 255 - min / 255) : d / (max / 255 + min / 255)
      if (s < 0.25) return null
      let h
      if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) * 60
      else if (max === g) h = ((b - r) / d + 2) * 60
      else h = ((r - g) / d + 4) * 60
      return h
    }
    let count = 0
    for (const el of document.querySelectorAll('*')) {
      const cs = getComputedStyle(el)
      for (const prop of ['color', 'backgroundColor', 'borderTopColor', 'borderLeftColor']) {
        const h = hueOf(cs[prop])
        if (h !== null && h >= 235 && h <= 305) { count += 1; break }
      }
    }
    return count
  })
}

const columnsOf = (locator) =>
  locator.evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(' ').filter(Boolean).length)

test.describe('discover — measured', () => {
  test('hero removed, stories, people, activities, communities @1440x900', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await authAs(page)

    const consoleErrors = []
    page.on('console', (msg) => { if (msg.type() === 'error') consoleErrors.push(msg.text()) })

    await page.goto('/dashboard')
    await page.evaluate(() => (document.fonts ? document.fonts.ready : Promise.resolve()))

    // --- 3.1 hero removed: no slideshow, content starts at the top ---
    expect(await page.getByTestId('discover-hero').count()).toBe(0)
    const topGap = await page.evaluate(() => {
      const main = document.querySelector('main') || document.body
      const first = main.querySelector('[data-testid], section, h1, h2')
      if (!first) return null
      return Math.round(first.getBoundingClientRect().top - main.getBoundingClientRect().top)
    })
    console.log(`[measure][1440x900] firstContentTopGap=${topGap}`)
    expect(topGap).not.toBeNull()
    expect(topGap).toBeLessThanOrEqual(48)

    // --- 3.2 stories row: add ring + unseen/seen rings with data-seen ---
    await expect(page.getByTestId('story-add-ring')).toBeVisible()
    expect(await page.getByTestId('story-ring').count()).toBeGreaterThan(0)
    const seenFlags = await page.getByTestId('story-ring').evaluateAll((els) =>
      els.map((el) => el.getAttribute('data-seen')),
    )
    expect(seenFlags.every((v) => v === 'true' || v === 'false')).toBe(true)

    // --- 3.3 people: 6 cards, 3 columns, equal sizes ---
    const peopleGrid = page.getByTestId('people-grid')
    await expect(peopleGrid).toBeVisible()
    expect(await page.getByTestId('member-card').count()).toBe(6)
    expect(await columnsOf(peopleGrid)).toBe(3)
    const cardBoxes = await page.getByTestId('member-card').evaluateAll((els) =>
      els.slice(0, 3).map((el) => {
        const r = el.getBoundingClientRect()
        const img = el.querySelector('img')
        return {
          w: Math.round(r.width),
          h: Math.round(r.height),
          imgH: img ? Math.round(img.getBoundingClientRect().height) : 0,
        }
      }),
    )
    expect(Math.abs(cardBoxes[0].w - cardBoxes[1].w)).toBeLessThanOrEqual(2)
    expect(Math.abs(cardBoxes[0].h - cardBoxes[1].h)).toBeLessThanOrEqual(4)
    const imgRatio = cardBoxes[0].imgH / cardBoxes[0].h
    console.log(`[measure][1440x900] peopleCard=${cardBoxes[0].w}x${cardBoxes[0].h} imgRatio=${imgRatio.toFixed(2)}`)
    expect(imgRatio).toBeGreaterThanOrEqual(0.38)
    expect(imgRatio).toBeLessThanOrEqual(0.52)
    expect(cardBoxes[0].h).toBeLessThanOrEqual(460)

    // images first: the card leads with a real <img> whose src is the member
    // photo (not an initials placeholder).
    await peopleGrid.scrollIntoViewIfNeeded()
    const firstImg = page.getByTestId('member-card').first().locator('img').first()
    await expect(firstImg).toBeVisible()
    const imgSrc = await firstImg.getAttribute('src')
    expect(imgSrc).toBeTruthy()
    expect(imgSrc.startsWith('http')).toBe(true)
    const loadedCount = await page.locator('img').evaluateAll(
      (els) => els.filter((el) => el.complete && el.naturalWidth > 0).length,
    )
    console.log(`[measure][1440x900] loadedImagesOnPage=${loadedCount}`)

    // --- 3.4 activities: 6 equal cards, 3 columns, date badge + price/Free ---
    const actGrid = page.getByTestId('activities-grid')
    await expect(actGrid).toBeVisible()
    expect(await page.getByTestId('activity-card').count()).toBe(6)
    expect(await columnsOf(actGrid)).toBe(3)
    await expect(page.getByTestId('activity-card').first()).toContainText('Free')
    const actImgs = await page.getByTestId('activity-card').evaluateAll((els) =>
      els.map((el) => {
        const img = el.querySelector('img')
        return img ? img.getAttribute('src') : null
      }),
    )
    console.log(`[measure][1440x900] activityImages=${actImgs.filter(Boolean).length}/${actImgs.length}`)
    expect(actImgs.every((s) => s && s.startsWith('http'))).toBe(true)

    // --- 3.5 communities: 6 cards, 3 columns, optimistic Join ---
    const comGrid = page.getByTestId('communities-grid')
    await expect(comGrid).toBeVisible()
    expect(await page.getByTestId('community-card').count()).toBe(6)
    expect(await columnsOf(comGrid)).toBe(3)
    await page.getByTestId('community-card').first().getByRole('button', { name: 'Join' }).click()
    await expect(page.getByTestId('community-card').first().getByRole('button', { name: 'Joined' })).toBeVisible()

    // --- 3.6 how it works / safe by design: icon-led (svg), no number badges ---
    await expect(page.getByRole('region', { name: 'How it works' })).toBeVisible()
    await expect(page.getByRole('region', { name: 'Safe by design' })).toBeVisible()
    expect(await page.getByRole('region', { name: 'How it works' }).locator('svg').count()).toBeGreaterThanOrEqual(3)

    // --- palette + surfaces ---
    expect(await purpleCount(page)).toBe(0)
    const bodyBg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor)
    expect(bodyBg).toBe('rgb(255, 255, 255)')

    // --- no console errors on this route (crash-free render) ---
    console.log(`[measure][1440x900] consoleErrors=${consoleErrors.length} ${JSON.stringify(consoleErrors.slice(0, 5))}`)
    expect(consoleErrors).toEqual([])

    await page.screenshot({ path: 'e2e/screenshots/discover-1440x900.png', fullPage: true })
  })

  test('say hello modal fits without scrolling @1280x720', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 })
    await authAs(page)
    await page.goto('/discover')

    await page.screenshot({ path: 'e2e/screenshots/discover-1280x720.png', fullPage: true })

    const card = page.getByTestId('member-card').first()
    await expect(card).toBeVisible()
    await card.getByRole('button', { name: 'Say hello' }).click()

    const modal = page.getByTestId('say-hello-modal')
    await expect(modal).toBeVisible()
    const box = await modal.boundingBox()
    expect(box.width).toBeLessThanOrEqual(1280)
    expect(box.height).toBeLessThanOrEqual(720)

    expect(await page.getByTestId('say-hello-chip').count()).toBeGreaterThan(0)
    await page.getByTestId('say-hello-chip').first().click()
    await page.getByTestId('say-hello-input').fill('Hello there!')
    await page.getByTestId('say-hello-send').click()
    await expect(page.getByTestId('say-hello-success')).toBeVisible()

    await page.screenshot({ path: 'e2e/screenshots/discover-sayhello-1280x720.png' })
  })

  test('story creator opens from the add ring @1440x900', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await authAs(page)
    await page.goto('/dashboard')

    await page.getByTestId('story-add-ring').click()
    const creator = page.getByTestId('story-creator')
    await expect(creator).toBeVisible()

    expect(await page.getByTestId('story-type-option').count()).toBe(4)
    const box = await creator.boundingBox()
    expect(box.height).toBeLessThanOrEqual(900)
    expect(box.width).toBeLessThanOrEqual(1440)
  })
})
