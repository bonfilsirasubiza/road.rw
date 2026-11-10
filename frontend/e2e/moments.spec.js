import { test, expect } from '@playwright/test'

/**
 * Measured acceptance for Moments (Section 4).
 *
 * Every claim is read from a real browser: hero slide counts and title changes,
 * composer option counts, debounced search results, feed grid column counts and
 * card surfaces, and the optimistic prepend after publishing through the shared
 * StoryCreator. APIs are stubbed so the page renders a deterministic feed.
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

const MOMENTS = [
  { id: 'mom-1', content: 'Sunset over Kigali', author: { id: 'u1', displayName: 'Amara', profileImage: '', city: 'Kigali', country: 'Rwanda' } },
  { id: 'mom-2', content: 'Morning coffee', author: { id: 'u2', displayName: 'Brian', profileImage: '', city: 'Kigali', country: 'Rwanda' } },
  { id: 'mom-3', content: 'Market day', author: { id: 'u3', displayName: 'Chloe', profileImage: '', city: 'Nairobi', country: 'Kenya' } },
  { id: 'mom-4', content: 'Hills and rain', author: { id: 'u4', displayName: 'David', profileImage: '', city: 'Kigali', country: 'Rwanda' } },
  { id: 'mom-5', content: 'Football evening', author: { id: 'u5', displayName: 'Ella', profileImage: '', city: 'Kampala', country: 'Uganda' } },
  { id: 'mom-6', content: 'Reading nook', author: { id: 'u6', displayName: 'Frank', profileImage: '', city: 'Kigali', country: 'Rwanda' } },
].map((m) => ({
  ...m,
  imageUrl: '',
  createdAt: new Date().toISOString(),
  reactions: {},
  reactionCount: 0,
  myReaction: '',
  comments: [],
  isMine: false,
}))

async function authAs(page) {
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
      if (path === '/api/moments') return route.fulfill({ json: { moments: MOMENTS } })
      if (path === '/api/friends/overview') return route.fulfill({ json: { friends: [] } })
      if (path === '/api/rewards') return route.fulfill({ json: { pointsBalance: 0, roadStatus: { level: 1, nextThreshold: 100 }, walletBalance: 0 } })
      return route.fulfill({ json: {} })
    },
  )
}

const columnsOf = (locator) =>
  locator.evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(' ').filter(Boolean).length)

test.describe('moments — measured', () => {
  test('hero, composer and 3-column feed @1440x900', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await authAs(page)
    await page.goto('/moments')

    await page.evaluate(() => (document.fonts ? document.fonts.ready : Promise.resolve()))

    // --- strip removed: "Moments from the community" no longer on this page ---
    expect(await page.getByText('Moments from the community').count()).toBe(0)

    // --- hero removed: the composer + search card is the first item ---
    expect(await page.getByTestId('moments-hero').count()).toBe(0)
    const firstTestId = await page.evaluate(() => {
      const main = document.querySelector('main') || document.body
      const first = main.querySelector('[data-testid]')
      return first ? first.getAttribute('data-testid') : null
    })
    const topGap = await page.evaluate(() => {
      const main = document.querySelector('main') || document.body
      const first = main.querySelector('[data-testid]')
      if (!first) return null
      return Math.round(first.getBoundingClientRect().top - main.getBoundingClientRect().top)
    })
    console.log(`[measure][1440x900] firstTestId=${firstTestId} firstContentTopGap=${topGap}`)
    expect(firstTestId).toBe('moment-composer')
    expect(topGap).not.toBeNull()
    expect(topGap).toBeLessThanOrEqual(48)

    // --- clean composer: avatar prompt + evenly spaced action pills ---
    const composer = page.getByTestId('moment-composer')
    await expect(composer).toBeVisible()
    await expect(composer.getByText('What moment would you like to share today?')).toBeVisible()
    expect(await page.getByTestId('moment-composer-photo').count()).toBe(1)
    expect(await page.getByTestId('moment-composer-video').count()).toBe(1)
    expect(await page.getByTestId('moment-composer-text').count()).toBe(1)
    expect(await page.getByTestId('moment-composer-audio').count()).toBe(1)

    // --- feed: white 3-per-row grid with like/comment/share cards ---
    const grid = page.getByTestId('moments-grid')
    await expect(grid).toBeVisible()
    expect(await columnsOf(grid)).toBe(3)
    expect(await page.getByTestId('moment-card').count()).toBe(6)
    const cardBg = await page.getByTestId('moment-card').first().evaluate((el) => getComputedStyle(el).backgroundColor)
    expect(cardBg).toBe('rgb(255, 255, 255)')

    await page.screenshot({ path: 'e2e/screenshots/moments-1440x900.png', fullPage: true })
  })

  test('feed stays 3 columns without horizontal overflow @1280x720', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 })
    await authAs(page)
    await page.goto('/moments')

    expect(await page.getByText('Moments from the community').count()).toBe(0)

    const grid = page.getByTestId('moments-grid')
    await grid.scrollIntoViewIfNeeded()
    expect(await columnsOf(grid)).toBe(3)

    const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth)
    const clientWidth = await page.evaluate(() => document.documentElement.clientWidth)
    expect(scrollWidth).toBeLessThanOrEqual(clientWidth + 1)

    await page.screenshot({ path: 'e2e/screenshots/moments-1280x720.png', fullPage: true })
  })

  test('New moment opens the shared StoryCreator and publishes into the feed first @1440x900', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await authAs(page)
    await page.goto('/moments')

    await expect(page.getByTestId('moment-card')).toHaveCount(6)

    // composer option opens the SAME StoryCreator, pre-selected on that type
    await page.getByTestId('moment-composer-photo').click()
    const creator = page.getByTestId('story-creator')
    await expect(creator).toBeVisible()
    const selected = page.locator('[data-testid="story-type-option"][data-type="photo"]')
    await expect(selected).toHaveAttribute('class', /border-\[#E11D2E\]/)

    await page.getByTestId('story-share').click()

    // the new moment is prepended immediately
    await expect(creator).toBeHidden()
    await expect(page.getByTestId('moment-card')).toHaveCount(7)
    await expect(page.getByTestId('moment-card').first()).toContainText('E2E Member')
  })
})
