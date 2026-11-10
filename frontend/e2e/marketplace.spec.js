import { test, expect } from '@playwright/test'
import { mockPortalSocket } from './helpers/mockSocket.js'

/**
 * Section 3 — Marketplace checkout. Measured acceptance:
 *  - buying an experience runs through the shared BookingModal
 *  - the stepper has Details / Payment / Confirm
 *  - choosing a payment method updates the fee and total
 *  - the final action redeems and shows the voucher reference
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

const EXPERIENCE = {
  id: 'exp-1',
  title: 'Sunset Boat Cruise',
  partner: 'Lake Kivu Tours',
  category: 'TOUR',
  priceRwf: 20000,
  capacity: 20,
  redeemedCount: 3,
  city: 'Kigali',
  address: 'Lake Kivu Marina',
  description: 'A calm evening on the water with drinks and music.',
}

const VOUCHER = {
  redemptionId: 'rd-1',
  voucherCode: 'ROAD-1234',
  experience: EXPERIENCE.title,
  amountPaid: 20000,
  balance: 50000,
  city: 'Kigali',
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
      if (path === '/api/marketplace/categories') return route.fulfill({ json: [{ key: 'TOUR', label: 'Tours' }] })
      if (path === '/api/marketplace/mine') return route.fulfill({ json: [] })
      if (path === '/api/marketplace/exp-1/redeem') return route.fulfill({ json: VOUCHER })
      if (path === '/api/marketplace') return route.fulfill({ json: [EXPERIENCE] })
      if (path === '/api/rewards') return route.fulfill({ json: { walletBalance: 70000 } })
      return route.fulfill({ json: {} })
    },
  )
}

test.describe('marketplace checkout — measured', () => {
  test('shared stepper: details, payment, confirm, redeem @1440x900', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await authAs(page)

    const consoleErrors = []
    page.on('console', (msg) => { if (msg.type() === 'error') consoleErrors.push(msg.text()) })

    await page.goto('/marketplace')
    await expect(page.getByText('Sunset Boat Cruise').first()).toBeVisible()

    // open the experience, then start checkout
    await page.getByText('Sunset Boat Cruise').first().click()
    await page.getByRole('button', { name: /Book this experience/i }).last().click()

    // --- shared booking modal with 3 steps ---
    await expect(page.getByTestId('booking-modal')).toBeVisible()
    const stepper = page.getByTestId('booking-stepper')
    await expect(stepper).toBeVisible()
    await expect(stepper.locator('[data-step-index]')).toHaveCount(3)
    await expect(stepper).toHaveAttribute('data-step', '0')
    await expect(page.getByTestId('booking-step-details')).toBeVisible()

    // step 1 -> payment
    await page.getByTestId('booking-stepper-next').click()
    await expect(stepper).toHaveAttribute('data-step', '1')
    await page.getByTestId('booking-method-card').click()
    await expect(page.getByTestId('booking-method-card')).toHaveAttribute('aria-pressed', 'true')

    // step 2 -> confirm, fee + total shown
    await page.getByTestId('booking-stepper-next').click()
    await expect(stepper).toHaveAttribute('data-step', '2')
    // card fee = 2.9% + 100 = 680 ; total = 20680
    await expect(page.getByTestId('booking-total')).toContainText('20,680')

    // confirm -> redeem -> voucher result
    await page.getByTestId('booking-stepper-next').click()
    await expect(page.getByTestId('booking-confirmation')).toBeVisible()
    await expect(page.getByTestId('booking-reference')).toContainText('rd-1')

    console.log(`[measure][marketplace][1440x900] consoleErrors=${consoleErrors.length} ${JSON.stringify(consoleErrors.slice(0, 5))}`)
    expect(consoleErrors).toEqual([])
    await page.screenshot({ path: 'e2e/screenshots/marketplace-1440x900.png', fullPage: true })
  })
})
