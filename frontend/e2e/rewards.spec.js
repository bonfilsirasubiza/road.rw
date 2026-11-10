import { test, expect } from '@playwright/test'
import { mockPortalSocket } from './helpers/mockSocket.js'

/**
 * Measured acceptance for Rewards, now that the page reads the shared rewards
 * store instead of per-page API calls.
 *
 * The store seeds a deterministic member (140 points, 640 lifetime → Social
 * tier, 52,000 RWF wallet), so every figure below is asserted exactly. Money,
 * missions, milestones and the referral link all run through the same store the
 * header and My Profile read.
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

const PROFILE = {
  preference: { interests: ['Music', 'Travel'], intentions: ['FRIENDSHIP'] },
  connectionStats: { connections: 12 },
  moments: [{ id: 'm1' }, { id: 'm2' }],
  badges: [],
}

// 1x1 transparent PNG so external imagery never leaves the test process.
const PIXEL = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
  'base64',
)

async function authAs(page) {
  await mockPortalSocket(page)
  await page.route('https://images.unsplash.com/**', (route) => route.fulfill({ contentType: 'image/png', body: PIXEL }))
  await page.route('**/assets/images/**', (route) => route.fulfill({ contentType: 'image/png', body: PIXEL }))

  await page.addInitScript((user) => {
    localStorage.setItem('roadnet_token', 'e2e-token')
    localStorage.setItem('roadnet_user', JSON.stringify(user))
    localStorage.setItem('portal.sidebar.collapsed', 'expanded')
    localStorage.setItem('portal.tour.seen', '1')
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: () => Promise.resolve() },
    })
  }, MEMBER)

  await page.route(
    (url) => url.pathname.startsWith('/api/'),
    (route) => {
      const path = new URL(route.request().url()).pathname
      if (path === '/api/me') return route.fulfill({ json: MEMBER })
      if (path === '/api/me/profile') return route.fulfill({ json: PROFILE })
      if (path === '/api/rewards/badges') return route.fulfill({ json: [] })
      if (path.includes('/trust')) return route.fulfill({ json: { score: 62, level: 'Good' } })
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
      for (const prop of ['color', 'backgroundColor', 'borderTopColor']) {
        const h = hueOf(cs[prop])
        if (h !== null && h >= 235 && h <= 305) { count += 1; break }
      }
    }
    return count
  })
}

test.describe('rewards — measured', () => {
  test.describe.configure({ timeout: 180000 })

  test('hero paints seeded values, catalogue shows shortfalls, history filters @1440x900', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await authAs(page)
    await page.goto('/rewards')
    await page.evaluate(() => (document.fonts ? document.fonts.ready : Promise.resolve()))

    const hero = page.getByTestId('rewards-hero')
    await expect(hero).toBeVisible()
    // `bg-white` is a translucent frosted pane (rgba(255,255,255,0.64)); white channels must stay pure.
    expect(
      (await hero.evaluate((el) => getComputedStyle(el).backgroundColor)).replace(/\s/g, ''),
    ).toMatch(/^rgba?\(255,255,255(,[0-9.]+)?\)$/)

    // Seeded balances, painted on first render (no count-up).
    await expect(page.getByTestId('points-balance')).toHaveText('140')
    await expect(page.getByTestId('points-value')).toContainText('1,400')
    await expect(page.getByTestId('wallet-balance')).toHaveText('₣52,000')

    // Social tier, 360 points from Adventurer, 28% across the span.
    expect(await page.getByTestId('points-progress').evaluate((el) => el.style.width)).toBe('28%')
    await expect(page.getByTestId('points-to-next')).toContainText('Adventurer')

    // Six catalogue cards, three per row; all six are unaffordable at 140 points.
    await expect(page.getByTestId('reward-card')).toHaveCount(6)
    const cols = await page.getByTestId('reward-catalogue').locator('div.grid').first().evaluate(
      (el) => getComputedStyle(el).gridTemplateColumns.split(' ').filter(Boolean).length,
    )
    expect(cols).toBe(3)
    await expect(page.getByTestId('reward-insufficient')).toHaveCount(6)
    await expect(page.getByTestId('reward-redeem')).toHaveCount(0)

    // History: defaults to earned (two seeded rows), other tabs are empty.
    await page.getByRole('tab', { name: 'Point History', exact: true }).click()
    await expect(page.getByTestId('point-history')).toBeVisible()
    await expect(page.getByTestId('history-row')).toHaveCount(2)
    await page.getByTestId('history-tab-sent').click()
    await expect(page.getByTestId('history-empty')).toBeVisible()

    // Palette + surface.
    expect(await purpleCount(page)).toBe(0)
    expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe('rgb(255, 255, 255)')

    await page.screenshot({ path: 'e2e/screenshots/rewards-1440x900.png', fullPage: true })
  })

  test('withdraw, top-up, mission, milestone and referral rules @1440x900', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await authAs(page)
    await page.goto('/rewards')

    const consoleErrors = []
    page.on('console', (msg) => { if (msg.type() === 'error') consoleErrors.push(msg.text()) })

    // Withdraw is inline (no dialog).
    await page.getByTestId('open-withdraw').click()
    const panel = page.getByTestId('money-panel')
    await expect(panel).toBeVisible()
    await expect(panel).toHaveAttribute('data-mode', 'withdraw')
    expect(await page.getByRole('dialog').count()).toBe(0)

    // Empty then below-minimum amounts are rejected in place.
    await page.getByTestId('money-continue').click()
    await expect(page.getByTestId('money-error')).toBeVisible()
    await page.getByTestId('money-amount').fill('500')
    await page.getByTestId('money-continue').click()
    await expect(page.getByTestId('money-error')).toContainText('minimum')

    // Card fee preview = 2.9% + 100 = 245 on 5,000; confirm moves the wallet.
    await page.getByTestId('money-amount').fill('5000')
    await page.getByTestId('money-method-card').click()
    await expect(page.getByTestId('money-fee')).toContainText('245')
    await page.getByTestId('money-continue').click()
    await page.getByTestId('money-confirm').click()
    await expect(page.getByTestId('money-success')).toBeVisible()
    await page.getByTestId('money-close').click()
    await expect(page.getByTestId('money-panel')).toHaveCount(0)

    // Store charges its 2.5% withdrawal fee (125): 52,000 - 5,125 = 46,875.
    await expect(page.getByTestId('wallet-balance')).toHaveText('₣46,875')

    // Top-up adds to the same wallet: 46,875 + 2,000 = 48,875.
    await page.getByTestId('open-topup').click()
    await expect(page.getByTestId('money-panel')).toHaveAttribute('data-mode', 'topup')
    await page.getByTestId('money-amount').fill('2000')
    await page.getByTestId('money-method-mobile_money').click()
    await page.getByTestId('money-continue').click()
    await page.getByTestId('money-confirm').click()
    await expect(page.getByTestId('money-success')).toBeVisible()
    await page.getByTestId('money-close').click()
    await expect(page.getByTestId('wallet-balance')).toHaveText('₣48,875')

    // Mission: complete-profile is seeded complete → claimable once → +20 points.
    await page.getByRole('tab', { name: 'Missions', exact: true }).click()
    await page.getByTestId('mission-claim-complete-profile').click()
    await expect(page.getByTestId('mission-claimed-complete-profile')).toBeVisible()
    await expect(page.getByTestId('points-balance')).toHaveText('160')

    // Milestones: four rows; the 500-point manual reward is reachable at 640 lifetime.
    await page.getByRole('tab', { name: 'Milestones', exact: true }).click()
    await expect(page.getByTestId('milestone-row')).toHaveCount(4)
    await page.getByTestId('milestone-claim-discount').click()
    await expect(page.getByTestId('milestone-claim-discount')).toHaveCount(0)

    // Referral: linking a valid code is accepted once.
    await page.getByRole('tab', { name: 'Referrals', exact: true }).click()
    await expect(page.getByTestId('referral-code')).not.toHaveText('—')
    await page.getByTestId('referral-input').fill('ABCD1234')
    await page.getByTestId('referral-apply').click()
    await expect(page.getByText('Referred by ABCD1234')).toBeVisible()

    console.log(`[measure][rewards][rules] consoleErrors=${consoleErrors.length} ${JSON.stringify(consoleErrors.slice(0, 5))}`)
    expect(consoleErrors).toEqual([])

    await page.screenshot({ path: 'e2e/screenshots/rewards-rules-1440x900.png', fullPage: true })
  })

  test('cross-page sync: a top-up on Rewards shows on My Profile without reload @1280x720', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 })
    await authAs(page)
    await page.goto('/rewards')
    await page.evaluate(() => { window.__spa = true })

    await page.getByTestId('open-topup').click()
    await page.getByTestId('money-amount').fill('3000')
    await page.getByTestId('money-method-mobile_money').click()
    await page.getByTestId('money-continue').click()
    await page.getByTestId('money-confirm').click()
    await expect(page.getByTestId('money-success')).toBeVisible()
    await page.getByTestId('money-close').click()
    await expect(page.getByTestId('wallet-balance')).toHaveText('₣55,000')

    // Client-side navigation only — the store singleton must survive. Profile
    // lives in the collapsed "Account" accordion group, so open it first.
    await page.locator('[data-group="account"]').click()
    await page.getByTestId('sidebar-group-account').getByRole('link', { name: 'Profile', exact: true }).click()
    await expect(page.getByRole('heading', { name: 'My profile' })).toBeVisible()
    await expect(page.getByTestId('profile-wallet')).toHaveText('₣55,000')
    expect(await page.evaluate(() => window.__spa)).toBe(true)

    await page.screenshot({ path: 'e2e/screenshots/rewards-sync-profile-1280x720.png', fullPage: true })
  })

  test('catalogue is one column with no horizontal overflow @390x844', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await authAs(page)
    await page.goto('/rewards')

    const grid = page.getByTestId('reward-catalogue').locator('div.grid').first()
    await grid.scrollIntoViewIfNeeded()
    expect(await grid.evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(' ').filter(Boolean).length)).toBe(1)

    const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth)
    const clientWidth = await page.evaluate(() => document.documentElement.clientWidth)
    expect(scrollWidth).toBeLessThanOrEqual(clientWidth + 1)

    await page.screenshot({ path: 'e2e/screenshots/rewards-390x844.png', fullPage: true })
  })
})
