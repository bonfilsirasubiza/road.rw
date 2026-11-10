import { test, expect } from '@playwright/test'
import { mockPortalSocket } from './helpers/mockSocket.js'

/**
 * Section 2 — Events. Measured acceptance:
 *  - three equal cards per row, the rest behind "See more events"
 *  - search + filters narrow the result count
 *  - booking runs through the shared BookingStepper and completes
 *  - the booking drawer does not scroll at 1280x720 / 1366x768 / 1440x900
 *  - 0 console errors
 */

const MEMBER = {
  id: 'e2e-member', username: 'e2e', displayName: 'E2E Member',
  email: 'e2e@example.com', role: 'USER', accountType: 'MEMBER',
  profileCompleted: true, verified: true,
}

const ISO = (daysAhead, hour = 18) => {
  const d = new Date(Date.now() + daysAhead * 864e5)
  d.setHours(hour, 0, 0, 0)
  return d.toISOString()
}

const EVENTS = [
  { id: 'e1', title: 'Rooftop Sundowner', category: 'MUSIC', description: 'Live DJ and city views.', venue: 'Skyline', city: 'Kigali', startsAt: ISO(3), capacity: 120, bookedCount: 74, price: 15000, pointsAward: 20 },
  { id: 'e2', title: 'Morning Kayak', category: 'ADVENTURE', description: 'Paddle at sunrise.', venue: 'Marina', city: 'Rubavu', startsAt: ISO(5, 6), capacity: 24, bookedCount: 11, price: 0, pointsAward: 20 },
  { id: 'e3', title: 'Street Food Night', category: 'FOOD', description: 'Twelve stalls.', venue: 'Yard', city: 'Kigali', startsAt: ISO(8, 19), capacity: 200, bookedCount: 140, price: 5000, pointsAward: 20 },
  { id: 'e4', title: 'Founders Coffee', category: 'NETWORKING', description: 'Morning meetup.', venue: 'Norrsken', city: 'Kigali', startsAt: ISO(12, 8), capacity: 60, bookedCount: 32, price: 0, pointsAward: 20 },
  { id: 'e5', title: 'Sunset Yoga', category: 'WELLNESS', description: 'Slow flow.', venue: 'Nyandungu', city: 'Kigali', startsAt: ISO(15, 17), capacity: 40, bookedCount: 18, price: 8000, pointsAward: 20 },
  { id: 'e6', title: 'Heritage Walk', category: 'CULTURE', description: 'Guide-led walk.', venue: 'Old Town', city: 'Huye', startsAt: ISO(20, 10), capacity: 30, bookedCount: 9, price: 12000, pointsAward: 20 },
]

const TICKET = { eventId: 'e1', title: 'Rooftop Sundowner', venue: 'Skyline', city: 'Kigali', bookingQr: 'RN-EVT-777', amountPaid: 15000 }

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
      if (/^\/api\/rewards\/events\/[^/]+\/book$/.test(path)) return route.fulfill({ json: TICKET })
      if (path === '/api/rewards/events') return route.fulfill({ json: EVENTS })
      if (path === '/api/rewards/events/mine') return route.fulfill({ json: [] })
      if (path === '/api/rewards/wallet') return route.fulfill({ json: { balance: 100000 } })
      return route.fulfill({ json: {} })
    },
  )
}

test.describe('events — measured', () => {
  test('three per row, search, see more, booking @1440x900', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await authAs(page)
    const consoleErrors = []
    page.on('console', (msg) => { if (msg.type() === 'error') consoleErrors.push(msg.text()) })

    await page.goto('/events')
    await expect(page.getByTestId('events-page')).toBeVisible()

    // --- three cards first ---
    const cards = page.getByTestId('event-card')
    await expect(cards).toHaveCount(3)
    await expect(page.getByTestId('events-see-more')).toBeVisible()

    // --- equal size + same row (3 columns) ---
    const boxes = await cards.evaluateAll((els) => els.map((el) => {
      const r = el.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }
    }))
    expect(Math.abs(boxes[0].y - boxes[1].y)).toBeLessThanOrEqual(2)
    expect(Math.abs(boxes[1].y - boxes[2].y)).toBeLessThanOrEqual(2)
    expect(boxes[0].w).toBe(boxes[1].w)
    expect(boxes[1].w).toBe(boxes[2].w)
    expect(boxes[0].h).toBe(boxes[1].h)

    // --- see more ---
    await page.getByTestId('events-see-more').click()
    await expect(cards).toHaveCount(6)

    // --- search narrows the count ---
    await page.getByPlaceholder(/Search events/i).fill('Kayak')
    await expect(page.getByTestId('events-count')).toContainText('1 event')
    await expect(page.getByTestId('events-see-more')).toHaveCount(0)

    // --- booking flow runs in the shared, portaled modal ---
    await page.keyboard.press('Escape')
    await page.getByRole('button', { name: 'Reset' }).click()
    await page.getByTestId('event-book').first().click()
    const modal = page.getByTestId('booking-modal')
    await expect(modal).toBeVisible()
    await expect(page.getByTestId('booking-modal-title')).toHaveText('Book this event')

    // Centred in the viewport regardless of scroll position.
    const centring = await page.evaluate(() => {
      const panel = document.querySelector('[data-testid="booking-modal"] [role="dialog"]')
      const r = panel.getBoundingClientRect()
      return { top: Math.round(r.top), center: Math.round(r.top + r.height / 2), vh: window.innerHeight }
    })
    expect(Math.abs(centring.center - centring.vh / 2)).toBeLessThanOrEqual(8)

    await expect(page.getByTestId('booking-stepper').locator('[data-step-index]')).toHaveCount(5)

    // fixed-date event: the date & time step is read-only and pre-chosen
    await expect(page.getByTestId('booking-fixed-time')).toBeVisible()
    await page.getByTestId('booking-stepper-next').click()   // time -> guests
    await page.getByTestId('booking-stepper-next').click()   // guests -> details
    await page.getByPlaceholder('Who is attending?').fill('E2E Member')
    await page.getByPlaceholder('07XX XXX XXX').fill('0788123456')
    await page.getByTestId('booking-stepper-next').click()   // details -> payment
    await page.getByTestId('booking-method-mobile_money').click()
    await page.getByTestId('booking-stepper-next').click()   // payment -> confirm
    await expect(page.getByTestId('booking-total')).toContainText('15,200')
    await page.getByTestId('booking-stepper-next').click()   // confirm -> book
    await expect(page.getByTestId('booking-reference')).toBeVisible()
    await expect(page.getByTestId('booking-reference')).toContainText('RN-EVE-')
    await page.getByTestId('booking-view-bookings').click()
    await expect(page.getByTestId('booking-modal')).toHaveCount(0)

    console.log(`[measure][events][1440x900] consoleErrors=${consoleErrors.length} ${JSON.stringify(consoleErrors.slice(0, 5))}`)
    expect(consoleErrors).toEqual([])
    await page.screenshot({ path: 'e2e/screenshots/events-1440x900.png', fullPage: true })
  })

  for (const vp of [{ width: 1280, height: 720 }, { width: 1366, height: 768 }, { width: 1440, height: 900 }]) {
    test(`booking modal stays centred and does not overflow the page @${vp.width}x${vp.height}`, async ({ page }) => {
      await page.setViewportSize(vp)
      await authAs(page)
      await page.goto('/events')
      await page.getByTestId('event-book').first().click()
      await expect(page.getByTestId('booking-modal')).toBeVisible()
      await page.getByTestId('booking-stepper-next').click()   // time -> guests
      await page.getByTestId('booking-stepper-next').click()   // guests -> details
      await page.getByPlaceholder('Who is attending?').fill('E2E Member')
      await page.getByPlaceholder('07XX XXX XXX').fill('0788123456')
      await page.getByTestId('booking-stepper-next').click()   // details -> payment

      // The panel fits inside the viewport (no page or panel overflow at rest).
      const fit = await page.evaluate(() => {
        const panel = document.querySelector('[data-testid="booking-modal"] [role="dialog"]')
        const body = document.querySelector('[data-testid="booking-modal-body"]')
        const r = panel.getBoundingClientRect()
        return {
          top: Math.round(r.top),
          bottom: Math.round(window.innerHeight - r.bottom),
          bodyScroll: body.scrollHeight - body.clientHeight,
          pageOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        }
      })
      expect(fit.top).toBeGreaterThanOrEqual(0)
      expect(fit.bottom).toBeGreaterThanOrEqual(0)
      expect(fit.bodyScroll).toBeLessThanOrEqual(2)
      expect(fit.pageOverflow).toBeLessThanOrEqual(0)

      // Close without booking (draft is dirty, so confirm the discard).
      await page.keyboard.press('Escape')
      await page.getByTestId('booking-discard-confirm').click()
      await expect(page.getByTestId('booking-modal')).toHaveCount(0)

      // still three columns behind the modal
      const w0 = await page.getByTestId('event-card').nth(0).boundingBox()
      const w1 = await page.getByTestId('event-card').nth(1).boundingBox()
      expect(Math.abs(w0.y - w1.y)).toBeLessThanOrEqual(2)
    })
  }
})
