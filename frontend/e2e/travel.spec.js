import { test, expect } from '@playwright/test'
import { mockPortalSocket } from './helpers/mockSocket.js'

/**
 * Section 4 — Travel / Passport. Measured acceptance:
 *  - white canvas on the page
 *  - destinations are three equal cards per row, the rest behind "See more"
 *  - search + budget + traveller filters narrow the result count
 *  - itinerary booking runs through the shared BookingStepper and completes
 *  - 0 console errors
 */

const MEMBER = {
  id: 'e2e-member', username: 'e2e', displayName: 'E2E Member',
  email: 'e2e@example.com', role: 'USER', accountType: 'MEMBER',
  profileCompleted: true, verified: true,
}

const COUNTRIES = [
  { id: 1, name: 'Rwanda', flag: '🇷🇼' },
  { id: 2, name: 'Tanzania', flag: '🇹🇿' },
]

const BOOKING = { reference: 'ROAD-TRIP-1', itineraryId: 'itin-1' }

async function authAs(page) {
  await mockPortalSocket(page)
  await page.addInitScript((user) => {
    localStorage.setItem('roadnet_token', 'e2e-token')
    localStorage.setItem('roadnet_user', JSON.stringify(user))
    localStorage.setItem('portal.sidebar.collapsed', 'expanded')
    localStorage.setItem('portal.tour.seen', '1')
    localStorage.setItem('roadnet_theme', 'sunrise')
  }, MEMBER)

  await page.route(
    (url) => url.pathname.startsWith('/api/'),
    (route) => {
      const req = route.request()
      const path = new URL(req.url()).pathname
      if (path === '/api/me') return route.fulfill({ json: MEMBER })
      if (path === '/api/passport') {
        if (req.method() === 'GET') return route.fulfill({ json: { available: true, trip: null } })
        return route.fulfill({ json: { available: true, trip: null } })
      }
      if (path === '/api/countries') return route.fulfill({ json: COUNTRIES })
      if (/^\/api\/travel\/itineraries\/[^/]+\/book$/.test(path)) return route.fulfill({ json: BOOKING })
      if (path === '/api/languages') return route.fulfill({ json: [] })
      return route.fulfill({ json: {} })
    },
  )
}

test.describe('travel / passport — measured', () => {
  test('white canvas, 3-up destinations, filters, itinerary booking @1440x900', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await authAs(page)
    const consoleErrors = []
    page.on('console', (msg) => { if (msg.type() === 'error') consoleErrors.push(msg.text()) })

    await page.goto('/passport')
    page.on('pageerror', (e) => console.log('[pageerror]', e.message))
    page.on('requestfailed', (r) => console.log('[requestfailed]', r.url(), r.failure()?.errorText))
    await expect(page.getByTestId('travel-page')).toBeVisible({ timeout: 30000 })

    // --- white canvas ---
    const canvas = await page.evaluate(() => {
      const bg = (sel) => {
        const el = sel === 'html' ? document.documentElement : document.querySelector(sel)
        return el ? getComputedStyle(el).backgroundColor : null
      }
      return { html: bg('html'), body: bg('body'), root: bg('#root'), main: bg('[data-testid="portal-main"]') }
    })
    for (const v of Object.values(canvas)) {
      expect(v).toMatch(/rgb\(255,\s*255,\s*255\)/)
    }

    // --- three equal destination cards ---
    const cards = page.getByTestId('travel-destination-cards').getByTestId('travel-card')
    await expect(cards).toHaveCount(3)
    const boxes = await cards.evaluateAll((els) => els.map((el) => {
      const r = el.getBoundingClientRect()
      return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }
    }))
    expect(Math.abs(boxes[0].y - boxes[1].y)).toBeLessThanOrEqual(2)
    expect(Math.abs(boxes[1].y - boxes[2].y)).toBeLessThanOrEqual(2)
    expect(boxes[0].w).toBe(boxes[1].w)
    expect(boxes[1].w).toBe(boxes[2].w)
    expect(boxes[0].h).toBe(boxes[1].h)

    // --- see more ---
    await expect(page.getByTestId('travel-destinations-see-more')).toBeVisible()
    await page.getByTestId('travel-destinations-see-more').click()
    await expect(cards).toHaveCount(6)

    // --- search narrows the count ---
    const count = page.getByTestId('travel-count')
    await page.getByPlaceholder(/Search destinations/i).fill('Kigali')
    await expect(count).toContainText('1 destination')
    await expect(page.getByTestId('travel-destinations-see-more')).toHaveCount(0)

    // --- reset then budget filter ---
    await page.keyboard.press('Escape')
    await page.getByRole('button', { name: 'Reset' }).click()
    await expect(count).toContainText('9 destinations')
    await page.getByLabel('Filter by budget').selectOption('low')
    await expect(count).toContainText('3 destinations')

    // --- travellers filter stacks with budget ---
    await page.getByLabel('Filter by travellers').selectOption('solo')
    await expect(count).toContainText('2 destinations')

    // --- booking completes through the shared stepper ---
    await page.getByRole('button', { name: 'Reset' }).click()
    await page.getByTestId('travel-itinerary-book').first().click()
    const checkout = page.getByTestId('itinerary-checkout')
    await expect(checkout).toBeVisible()
    await expect(checkout.locator('[data-step-index]')).toHaveCount(3)
    await page.getByTestId('booking-stepper-next').click()   // details -> confirm
    await expect(checkout).toHaveAttribute('data-step', '1')
    await page.getByTestId('booking-stepper-next').click()   // confirm -> book
    await expect(page.getByText('Trip reserved!')).toBeVisible()
    await expect(page.getByText('ROAD-TRIP-1')).toBeVisible()

    console.log(`[measure][travel][1440x900] consoleErrors=${consoleErrors.length} ${JSON.stringify(consoleErrors.slice(0, 5))}`)
    expect(consoleErrors).toEqual([])
    await page.screenshot({ path: 'e2e/screenshots/travel-1440x900.png', fullPage: true })
  })
})
