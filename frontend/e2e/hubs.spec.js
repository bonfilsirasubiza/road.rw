import { test, expect } from '@playwright/test'
import { mockPortalSocket } from './helpers/mockSocket.js'

/**
 * Section 5 — City hubs. Measured acceptance:
 *  - the list is a two-column grid of city cards
 *  - each card shows People / Events / Businesses counts and hub reward points
 *  - opening a hub shows stat tiles and tab badges that read the SAME number
 *    (regression guard for "Events tile says 5 but the tab badge says 0")
 *  - People is a real tab again, and Join flips aria-pressed
 */

const MEMBER = {
  id: 'e2e-member',
  username: 'e2e',
  displayName: 'E2E Member',
  email: 'e2e@example.com',
  role: 'USER',
  accountType: 'MEMBER',
  profileCompleted: true,
  verified: true,
}

const HUBS = [
  { name: 'Kigali', country: 'Rwanda', people: 12, events: 5, experiences: 3, businesses: 6, rewardPoints: 12000 },
  { name: 'Nairobi', country: 'Kenya', people: 8, events: 2, experiences: 5, businesses: 3, rewardPoints: 8000 },
  { name: 'Huye', country: 'Rwanda', people: 4, events: 1, experiences: 1, businesses: 2, rewardPoints: 3000 },
  { name: 'Musanze', country: 'Rwanda', people: 3, events: 1, experiences: 2, businesses: 1, rewardPoints: 2000 },
  { name: 'Rubavu', country: 'Rwanda', people: 2, events: 0, experiences: 1, businesses: 1, rewardPoints: 1000 },
]

// The detail payload deliberately disagrees with the list summary (list says 5
// events, detail returns none). The page must never show both numbers.
const CITY = {
  people: [{ id: 'p1', displayName: 'Someone', city: 'Kigali', profession: 'Designer', verified: true }],
  events: [],
  experiences: [{ id: 'x1', title: 'Coffee Tour', price: 5000, capacity: 8, providerName: 'Kigali Tours' }],
  businesses: [{ id: 'b1', businessName: 'Corner Cafe', city: 'Kigali' }],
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
      const path = new URL(route.request().url()).pathname
      if (path === '/api/me') return route.fulfill({ json: MEMBER })
      if (path === '/api/cities/hubs') return route.fulfill({ json: HUBS })
      if (path.startsWith('/api/cities/')) return route.fulfill({ json: CITY })
      return route.fulfill({ json: {} })
    },
  )
}

const num = async (locator) => Number((await locator.innerText()).replace(/[^\d]/g, ''))

test.describe('city hubs — measured', () => {
  test('two-column list, back link, matching count badges, join toggle @1440x900', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await authAs(page)

    const consoleErrors = []
    page.on('console', (msg) => { if (msg.type() === 'error') consoleErrors.push(msg.text()) })

    await page.goto('/hubs')
    await expect(page.getByRole('heading', { name: 'ROAD City Hubs' })).toBeVisible()

    // --- list is a two-column grid ---
    const grid = page.getByTestId('hubs-grid')
    const cols = await grid.evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(' ').length)
    expect(cols).toBe(2)

    // --- first 4 hubs, then a "See more" control ---
    await expect(grid.locator(':scope > article')).toHaveCount(4)
    await expect(page.getByRole('button', { name: /See more cities/i })).toBeVisible()

    // --- open the first hub ---
    await page.getByRole('button', { name: /Explore ROAD Kigali/i }).click()
    await expect(page.getByRole('heading', { name: 'ROAD Kigali' })).toBeVisible()
    await expect(page.getByRole('button', { name: /City hubs/i })).toBeVisible()

    // --- People is a real tab and is selected by default ---
    const tabs = page.getByTestId('hub-tabs')
    await expect(tabs.getByRole('button', { name: /People/ })).toBeVisible()
    await expect(page.getByText('Someone')).toBeVisible()

    // --- stat tile and tab badge agree (the reported "5 vs 0" bug) ---
    const statEvents = await num(page.getByTestId('hub-stat-events'))
    const badgeEvents = await num(page.getByTestId('hub-tab-badge-events'))
    expect(statEvents).toBe(badgeEvents)
    expect(statEvents).toBe(0)

    // --- opening the empty Events tab shows an empty state, not a stale count ---
    await tabs.getByRole('button', { name: /Events/ }).click()
    await expect(page.getByText(/No events yet/i)).toBeVisible()

    // --- join toggle flips ---
    const join = page.getByTestId('hub-join')
    await expect(join).toHaveAttribute('aria-pressed', 'false')
    await join.click()
    await expect(join).toHaveAttribute('aria-pressed', 'true')
    await join.click()
    await expect(join).toHaveAttribute('aria-pressed', 'false')

    console.log(`[measure][hubs][1440x900] cols=${cols} statEvents=${statEvents} badgeEvents=${badgeEvents} consoleErrors=${consoleErrors.length} ${JSON.stringify(consoleErrors.slice(0, 5))}`)
    expect(consoleErrors).toEqual([])
    await page.screenshot({ path: 'e2e/screenshots/hubs-1440x900.png', fullPage: true })
  })
})
