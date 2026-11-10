import { test } from '@playwright/test'
import { mockPortalSocket } from './helpers/mockSocket.js'

/**
 * FAST-START status sweep. Visits every portal route at 1440x900 and records,
 * per route: Vite error overlay, console errors, failed /api requests, body
 * background, and whether the section's key feature is present.
 *
 * This spec never fails the suite; it only measures and prints a machine
 * readable block (`__STATUS__{...}`) plus per-route screenshots.
 */

const MEMBER = {
  id: 'e2e-member',
  username: 'e2e',
  displayName: 'E2E Member',
  email: 'e2e@example.com',
  role: 'USER',
  accountType: 'MEMBER',
  profileCompleted: true,
  plan: 'PLATINUM',
}

const ROUTES = [
  { section: 'C', name: 'Sidebar / Discover', path: '/discover', selector: 'nav' },
  { section: 'D', name: 'Rewards', path: '/rewards', selector: '[data-testid="rewards-hero"]' },
  { section: 'E', name: 'Profile', path: '/profile', selector: '[data-testid="profile-portrait"]' },
  { section: 'F', name: 'Membership', path: '/subscription', selector: '[data-testid="plan-cards"]' },
  { section: 'G', name: 'City hubs', path: '/hubs', text: 'city hub' },
  { section: 'H', name: 'Preferences', path: '/preferences', selector: 'h1' },
  { section: 'B', name: 'Activities → Browse', path: '/experiences', selector: '[data-testid="activities-page"]' },
  { section: 'B', name: 'Events', path: '/events', selector: '[data-testid="events-page"]' },
  { section: 'B', name: 'Marketplace', path: '/marketplace', text: 'Marketplace' },
  { section: 'B', name: 'My bookings', path: '/bookings', text: 'booking' },
  { section: 'C', name: 'Road Manager', path: '/road-manager', selector: 'h1' },
  { section: 'A', name: 'Moments', path: '/moments', text: 'Moment' },
  { section: 'C', name: 'Connection', path: '/connection', text: 'Message' },
]

const ACCESS = { walletBalance: 52000, roadStatus: 'Social', boosts: { allowancePerWeek: 1 }, currency: 'RWF' }

async function authAs(page) {
  await mockPortalSocket(page)
  await page.addInitScript((user) => {
    localStorage.setItem('roadnet_token', 'e2e-token')
    localStorage.setItem('roadnet_user', JSON.stringify(user))
    localStorage.setItem('portal.tour.seen', '1')
  }, MEMBER)

  await page.route(
    (url) => url.pathname.startsWith('/api/') || url.pathname === '/trust',
    (route) => {
      const req = route.request()
      const path = new URL(req.url()).pathname
      if (path === '/api/me') return route.fulfill({ json: MEMBER })
      if (path === '/api/me/access' || path === '/api/subscription/access') return route.fulfill({ json: ACCESS })
      if (path === '/api/me/profile' || path === '/api/profile') return route.fulfill({ json: { id: 'e2e-member', displayName: 'E2E Member', languages: [] } })
      if (path === '/api/rewards' || path === '/api/wallet' || path === '/trust') {
        return route.fulfill({ json: { pointsBalance: 140, lifetimePoints: 380, tier: 'social', walletBalance: 52000, trustScore: 42, currency: 'RWF', ledger: [] } })
      }
      /* Everything else is modelled as an empty collection: the backend returns
         arrays for list endpoints, and this matches the app's empty state. */
      return route.fulfill({ json: [] })
    },
  )
}

const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

test('status sweep @1440x900', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await authAs(page)

  const results = []
  for (const r of ROUTES) {
    const consoleErrors = []
    const failed = []
    const onConsole = (msg) => { if (msg.type() === 'error') consoleErrors.push(msg.text()) }
    const onFailed = (req) => { if (new URL(req.url()).pathname.startsWith('/api/')) failed.push(req.url()) }
    page.on('console', onConsole)
    page.on('requestfailed', onFailed)

    let overlay = false
    let bodyBg = ''
    let feature = false
    let note = ''
    try {
      await page.goto(r.path, { waitUntil: 'domcontentloaded' })
      await page.waitForTimeout(900)
      overlay = await page.evaluate(() => !!document.querySelector('vite-error-overlay'))
      bodyBg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor)
      if (r.selector) feature = (await page.locator(r.selector).count()) > 0
      else if (r.text) feature = (await page.getByText(new RegExp(r.text, 'i')).count()) > 0
    } catch (e) {
      note = String(e.message || e).slice(0, 120)
    }

    page.off('console', onConsole)
    page.off('requestfailed', onFailed)

    const entry = { section: r.section, name: r.name, path: r.path, overlay, consoleErrors: consoleErrors.length, consoleSample: consoleErrors.slice(0, 2), failed: failed.length, bodyBg, feature, note }
    results.push(entry)
    try { await page.screenshot({ path: `e2e/screenshots/status-${slug(r.name)}-1440x900.png`, fullPage: false }) } catch { /* ignore */ }
    console.log(`[status][${r.section}] ${r.name} (${r.path}) overlay=${overlay} err=${consoleErrors.length} failed=${failed.length} bg=${bodyBg} feature=${feature}${note ? ' note=' + note : ''}`)
  }

  console.log('__STATUS__' + JSON.stringify(results))
})
