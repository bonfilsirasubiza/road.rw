import { test, expect } from '@playwright/test'
import { mockPortalSocket } from './helpers/mockSocket.js'

/**
 * Measured acceptance for Section 1 — Activities (`/experiences`).
 *
 * Every claim is read from a real browser: the shared search box, the filters,
 * the number of cards shown before "See more", the five-step booking wizard and
 * the My bookings page. APIs are stubbed so the catalogue is deterministic.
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

const ISO = (daysAhead) => new Date(Date.now() + daysAhead * 864e5).toISOString()

const CATEGORIES = ['WELLNESS', 'TOUR', 'FOOD', 'ADVENTURE', 'CULTURE', 'SPORTS']
const LOCATIONS = ['Kigali', 'Musanze', 'Huye', 'Rubavu', 'Kigali', 'Nairobi']

const LISTINGS = Array.from({ length: 6 }).map((_, i) => ({
  id: `act-${i + 1}`,
  title: `Activity ${i + 1}`,
  description: `A memorable activity number ${i + 1} in the region.`,
  category: CATEGORIES[i],
  status: 'PUBLISHED',
  price: i % 2 === 0 ? 0 : 25 + i * 10,
  currency: 'USD',
  virtual: false,
  locationName: LOCATIONS[i],
  provider: { businessName: `Provider ${i + 1}`, city: LOCATIONS[i] },
  tags: ['Outdoor', 'Guided'],
  slots: [
    { id: `slot-${i + 1}-a`, startTime: ISO(i + 1), durationMinutes: 90, locked: false },
    { id: `slot-${i + 1}-b`, startTime: ISO(i + 2), durationMinutes: 90, locked: false },
  ],
}))

const BOOKINGS = [
  {
    id: 'bk-1',
    reference: 'RN-ABC123',
    listingId: 'act-2',
    listingTitle: 'Activity 2',
    slotStart: ISO(1),
    guests: 2,
    status: 'REQUESTED',
  },
]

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
      if (path === '/api/listings') return route.fulfill({ json: LISTINGS })
      if (path.startsWith('/api/listings/')) {
        const id = path.split('/').pop()
        return route.fulfill({ json: LISTINGS.find((l) => l.id === id) || LISTINGS[0] })
      }
      if (path === '/api/bookings' && req.method() === 'POST') {
        return route.fulfill({ json: { id: 'bk-new', reference: 'RN-NEW001', status: 'REQUESTED', listingTitle: 'Activity 1', guests: 1 } })
      }
      if (path === '/api/bookings') return route.fulfill({ json: BOOKINGS })
      if (path.endsWith('/cancel')) return route.fulfill({ json: { ok: true } })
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

test.describe('activities — measured', () => {
  test('search, filters, three-first grid and five-step booking @1440x900', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await authAs(page)

    const consoleErrors = []
    page.on('console', (msg) => { if (msg.type() === 'error') consoleErrors.push(msg.text()) })
    const failed = []
    page.on('requestfailed', (r) => { if (new URL(r.url()).pathname.startsWith('/api/')) failed.push(r.url()) })

    await page.goto('/experiences')
    await expect(page.getByTestId('activities-page')).toBeVisible()

    // --- shared SearchBox is used ---
    await expect(page.getByPlaceholder('Search activities, providers…')).toBeVisible()

    // --- filters present ---
    await expect(page.getByRole('button', { name: 'All', exact: true })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Under $25' })).toBeVisible()

    // --- grid shows three cards first ---
    const cards = page.getByTestId('activities-cards').getByRole('button', { name: /View details for/ })
    expect(await cards.count()).toBe(3)
    const cols = await page.getByTestId('activities-cards').evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(' ').filter(Boolean).length)
    expect(cols).toBe(3)

    // --- See more reveals the rest ---
    await page.getByTestId('activities-see-more').click()
    expect(await cards.count()).toBe(6)
    expect(await page.getByTestId('activities-see-more').count()).toBe(0)

    // --- My bookings sub-link points at /bookings ---
    const myBookings = page.getByTestId('activities-my-bookings')
    await expect(myBookings).toBeVisible()
    expect(await myBookings.getAttribute('href')).toBe('/bookings')

    // --- open the shared booking modal from a card ---
    await page.getByTestId('experience-book').first().click()
    await expect(page.getByTestId('booking-modal')).toBeVisible()
    const stepper = page.getByTestId('booking-stepper')
    await expect(stepper).toBeVisible()
    expect(await stepper.locator('[data-step-index]').count()).toBe(5)

    // step 0 = date & time: pick the first day that has slots
    await expect(page.getByTestId('booking-step-time')).toBeVisible()
    await page.locator('[data-testid^="booking-day-"]:not([disabled])').first().click()
    const slots = page.getByTestId('booking-slots')
    await slots.first().waitFor({ state: 'visible' })
    await slots.locator('button').first().click()
    await page.getByTestId('booking-stepper-next').click()

    // step 1 = guests
    await expect(page.getByTestId('booking-step-guests')).toBeVisible()
    await page.getByTestId('booking-stepper-next').click()

    // step 2 = your details
    await expect(page.getByTestId('booking-step-details')).toBeVisible()
    await page.locator('input[autocomplete="name"]').fill('E2E Member')
    await page.locator('input[inputmode="tel"]').fill('0788123456')
    await page.getByTestId('booking-stepper-next').click()

    // step 3 = payment
    await expect(page.getByTestId('booking-step-payment')).toBeVisible()
    await page.getByTestId('booking-method-mobile_money').click()
    await page.getByTestId('booking-stepper-next').click()

    // step 4 = confirm → submit
    await expect(page.getByTestId('booking-step-confirm')).toBeVisible()
    await page.getByTestId('booking-stepper-next').click()
    await expect(page.getByTestId('booking-confirmation')).toBeVisible()

    // --- palette + surfaces ---
    expect(await purpleCount(page)).toBe(0)

    expect(failed).toEqual([])
    console.log(`[measure][1440x900] consoleErrors=${consoleErrors.length} ${JSON.stringify(consoleErrors.slice(0, 5))}`)
    expect(consoleErrors).toEqual([])

    await page.screenshot({ path: 'e2e/screenshots/activities-1440x900.png', fullPage: true })
  })

  test('My bookings page lists rows @1280x720', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 })
    await authAs(page)

    const consoleErrors = []
    page.on('console', (msg) => { if (msg.type() === 'error') consoleErrors.push(msg.text()) })

    await page.goto('/bookings')
    await expect(page.getByText('My bookings', { exact: false }).first()).toBeVisible()
    await expect(page.getByText('RN-ABC123')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Cancel' })).toBeVisible()

    const bodyBg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor)
    expect(bodyBg).toBe('rgb(255, 255, 255)')
    expect(await purpleCount(page)).toBe(0)
    expect(consoleErrors).toEqual([])

    await page.screenshot({ path: 'e2e/screenshots/bookings-1280x720.png', fullPage: true })
  })
})
