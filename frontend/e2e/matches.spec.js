import { test, expect } from '@playwright/test'

/**
 * Measured acceptance for Matches (Section 5).
 *
 * Every claim is read from a real browser: grid column counts and card sizes,
 * the static red compatibility ring's stroke colour, the white card surface,
 * the filters bar narrowing results, and the Follow toggle / profile routing.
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

const PHOTO = 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=640&h=800&q=75'

const CANDIDATES = Array.from({ length: 6 }).map((_, i) => ({
  id: `cand-${i + 1}`,
  displayName: `Candidate ${i + 1}`,
  age: 24 + i,
  city: 'Kigali',
  country: 'Rwanda',
  compatibilityPercentage: 82 - i * 5,
  interests: ['Travel', 'Music', i % 2 ? 'Food' : 'Tech'],
  blueTick: i % 2 === 0,
  online: i % 3 === 0,
  profileImage: PHOTO,
  bio: `Candidate ${i + 1} bio`,
  distanceKm: (i + 1) * 10,
  mutualFriends: i + 1,
  gallery: [PHOTO, PHOTO],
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
      if (path === '/api/discover') return route.fulfill({ json: { candidates: CANDIDATES, totalElements: CANDIDATES.length } })
      if (path === '/api/discover/profile-score') return route.fulfill({ json: { maximumAchievable: 80 } })
      if (path === '/api/connection') return route.fulfill({ json: { conversations: [] } })
      if (path === '/api/friends/overview') return route.fulfill({ json: { friends: [] } })
      return route.fulfill({ json: {} })
    },
  )
}

const columnsOf = (locator) =>
  locator.evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(' ').filter(Boolean).length)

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

test.describe('matches — measured', () => {
  test('filters, 3-column grid, white cards and red compatibility ring @1440x900', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await authAs(page)
    await page.goto('/matches')

    await page.evaluate(() => (document.fonts ? document.fonts.ready : Promise.resolve()))

    await expect(page.getByTestId('matches-filters')).toBeVisible()
    const grid = page.getByTestId('matches-grid')
    await expect(grid).toBeVisible()
    expect(await columnsOf(grid)).toBe(3)
    expect(await page.getByTestId('match-card').count()).toBe(6)

    // static red compatibility ring (no count-up): the progress circle is #E11D2E
    const ringStroke = await page.getByTestId('match-compatibility').first().locator('circle').nth(1).evaluate(
      (el) => getComputedStyle(el).stroke,
    )
    expect(ringStroke).toBe('rgb(225, 29, 46)')
    const ringValue = await page.getByTestId('match-compatibility').first().getAttribute('data-value')
    expect(Number(ringValue)).toBe(82)

    // white card surface
    const cardBg = await page.getByTestId('match-card').first().evaluate((el) => getComputedStyle(el).backgroundColor)
    expect(cardBg).toBe('rgb(255, 255, 255)')

    // image-first: the card leads with a real <img> whose src is the photo
    const imgSrc = await page.getByTestId('match-card').first().locator('img').first().getAttribute('src')
    expect(imgSrc && imgSrc.startsWith('http')).toBe(true)

    // age filter narrows the results (ages 24..29 → >=27 leaves 3)
    await page.getByTestId('matches-age-min').fill('27')
    await expect(page.getByTestId('match-card')).toHaveCount(3)
    await page.getByTestId('matches-reset').click()
    await expect(page.getByTestId('match-card')).toHaveCount(6)

    // like toggles
    const like = page.getByTestId('match-like').first()
    await like.click()
    await expect(like).toHaveAttribute('aria-pressed', 'true')

    // palette + surfaces
    expect(await purpleCount(page)).toBe(0)
    expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe('rgb(255, 255, 255)')

    await page.screenshot({ path: 'e2e/screenshots/matches-1440x900.png', fullPage: true })
  })

  test('grid stays 3 columns without horizontal overflow @1280x720', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 })
    await authAs(page)
    await page.goto('/matches')

    const grid = page.getByTestId('matches-grid')
    await grid.scrollIntoViewIfNeeded()
    expect(await columnsOf(grid)).toBe(3)

    const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth)
    const clientWidth = await page.evaluate(() => document.documentElement.clientWidth)
    expect(scrollWidth).toBeLessThanOrEqual(clientWidth + 1)

    await page.screenshot({ path: 'e2e/screenshots/matches-1280x720.png', fullPage: true })
  })

  test('follow toggles and view profile opens the member route @1440x900', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await authAs(page)
    await page.goto('/matches')

    // Follow → Following → Follow again.
    const follow = page.getByTestId('match-follow').first()
    await expect(follow).toHaveAttribute('data-state', 'none')
    await follow.click()
    await expect(page.getByTestId('match-follow').first()).toHaveAttribute('data-state', 'requested')
    await expect(page.getByTestId('match-follow').first()).toContainText('Following')
    await page.getByTestId('match-follow').first().click()
    await expect(page.getByTestId('match-follow').first()).toHaveAttribute('data-state', 'none')

    // View profile navigates to the shared member profile route.
    await page.getByTestId('match-view').nth(1).click()
    await expect(page).toHaveURL(/\/member\/cand-2$/)

    await page.screenshot({ path: 'e2e/screenshots/matches-follow-1440x900.png' })
  })
})
