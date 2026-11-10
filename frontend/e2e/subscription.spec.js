import { test, expect } from '@playwright/test'
import { mockPortalSocket } from './helpers/mockSocket.js'

/**
 * Section 7 — Subscription. Measured acceptance:
 *  - plan cards lay out two-up (not four-up)
 *  - monthly/yearly toggle is present and sticky with the amount
 *  - each plan's price reflects the billing period (yearly = 10 months)
 *  - features are compact (collapsed) with a "See all features" expander
 *  - choosing a plan opens the shared BookingModal (membership flow) rather than
 *    firing the purchase immediately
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

const SERVICES = [
  { key: 'svc-chat', label: 'Chat', category: 'Connect', tiers: ['PLUS', 'GOLD', 'PLATINUM'] },
  { key: 'svc-likes', label: 'Unlimited likes', category: 'Connect', tiers: ['PLUS', 'GOLD', 'PLATINUM'] },
  { key: 'svc-cards', label: 'Road Cards', category: 'Rewards', tiers: ['GOLD', 'PLATINUM'] },
]

const PLANS = [
  { tier: 'FREE', name: 'Road FREE', services: ['Basic matching', '10 likes / day', 'Standard events'] },
  { tier: 'PLUS', name: 'Road PLUS', services: ['Unlimited likes', 'Premium cards', '2 boosts / week', 'Priority visibility'] },
  { tier: 'GOLD', name: 'Road GOLD', services: ['Unlimited likes', 'Premium cards', '4 boosts / week', 'Badges', 'Events'] },
  { tier: 'PLATINUM', name: 'Road PLATINUM', services: ['Everything', 'Unlimited boosts', 'VIP'] },
]

const ACCESS = {
  roadStatus: 'Navigator',
  features: {
    basicMatching: true,
    unlimitedLikes: false,
    dailyLikeLimit: 20,
    messagingVerifiedOnly: false,
    cardAccess: true,
    premiumCards: false,
    rewinds: false,
    passport: false,
    picturesVideo: true,
    premiumEvents: false,
    vipExperiences: false,
    generousWealthBadges: false,
  },
  boosts: { allowancePerWeek: 1 },
}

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
      const req = route.request()
      const path = new URL(req.url()).pathname
      if (path === '/api/me') return route.fulfill({ json: MEMBER })
      if (path === '/api/me/access') return route.fulfill({ json: { walletBalance: 42000 } })
      if (path === '/api/subscription') return route.fulfill({ json: { plan: 'FREE' } })
      if (path === '/api/subscription/plans') return route.fulfill({ json: PLANS })
      if (path === '/api/subscription/access') return route.fulfill({ json: ACCESS })
      if (path === '/api/subscription/services') return route.fulfill({ json: { services: SERVICES, categories: ['Connect', 'Rewards'] } })
      if (path === '/api/subscription/purchase') return route.fulfill({ json: { plan: 'PLUS' } })
      return route.fulfill({ json: {} })
    },
  )
}

test.describe('subscription — measured', () => {
  test('two-up plans, billing toggle, compact features, shared upgrade modal @1440x900', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await authAs(page)

    const consoleErrors = []
    page.on('console', (msg) => { if (msg.type() === 'error') consoleErrors.push(msg.text()) })
    const failed = []
    page.on('requestfailed', (r) => { if (new URL(r.url()).pathname.startsWith('/api/')) failed.push(r.url()) })

    await page.goto('/subscription')

    // --- two-up grid ---
    const grid = page.getByTestId('plan-cards')
    await expect(grid).toBeVisible()
    const cols = await grid.evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(' ').filter(Boolean).length)
    expect(cols).toBe(2)

    // --- four plan cards ---
    for (const t of ['FREE', 'PLUS', 'GOLD', 'PLATINUM']) {
      await expect(page.getByTestId(`plan-${t}`)).toBeVisible()
    }

    // --- monthly prices ---
    await expect(page.getByTestId('plan-price-PLUS')).toContainText('15,000')

    // --- billing toggle re-prices: yearly = 10 months = 150,000 ---
    await page.getByRole('tab', { name: 'Yearly', exact: false }).click()
    await expect(page.getByTestId('plan-price-PLUS')).toContainText('150,000')
    await page.getByRole('tab', { name: 'Monthly', exact: false }).click()
    await expect(page.getByTestId('plan-price-PLUS')).toContainText('15,000')

    // --- features collapsed by default, expander reveals ---
    const expander = page.getByTestId('plan-expand-PLUS')
    await expect(expander).toContainText('See all features')
    await expander.click()
    await expect(expander).toContainText('See fewer features')

    // --- choosing a plan opens the shared membership modal (does not buy yet) ---
    await page.getByTestId('plan-choose-PLUS').click()
    await expect(page.getByTestId('booking-modal')).toBeVisible()
    const stepper = page.getByTestId('booking-stepper')
    await expect(stepper.locator('[data-step-index]')).toHaveCount(3)

    // plan -> payment
    await page.getByTestId('booking-stepper-next').click()
    await page.getByTestId('booking-method-mobile_money').click()
    await page.getByTestId('booking-stepper-next').click()

    // confirm shows the plan price (membership carries no gateway fee)
    await expect(page.getByTestId('booking-total')).toContainText('15,000')
    await page.getByTestId('booking-stepper-next').click()

    // after purchase the success banner shows and the modal closes
    await expect(page.getByText('You are now on PLUS. Enjoy the open road.')).toBeVisible()
    await expect(page.getByTestId('booking-modal')).toHaveCount(0)

    expect(failed).toEqual([])
    console.log(`[measure][1440x900] consoleErrors=${consoleErrors.length} ${JSON.stringify(consoleErrors.slice(0, 5))}`)
    expect(consoleErrors).toEqual([])
    await page.screenshot({ path: 'e2e/screenshots/subscription-1440x900.png', fullPage: true })
  })
})
