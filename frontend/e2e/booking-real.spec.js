import { test, expect } from '@playwright/test'

/**
 * Real-backend booking spec — NO stubs.
 *
 * Every other booking spec stubs /api/** (and, for experiences/events, runs the
 * in-browser MockBookingProvider), so it never exercises the real submit path.
 * This spec talks to a live backend through the Vite proxy
 * (frontend/vite.config.js: /api -> http://localhost:8080) with no `page.route`
 * interception and no `mockPortalSocket`.
 *
 * Requirements (also recorded in PROGRESS.md, section "booking-real"):
 *   - backend running on :8080 with a seeded Postgres  (`docker compose up -d db backend`)
 *   - `GET /api/health` -> 200  (permitAll in SecurityConfig)
 *   - a seeded individual account (default amina.kane@example.com / SeedPass123!)
 *   - at least one PUBLISHED, bookable activity in the catalogue
 *
 * Run:  E2E_REAL_IDENTIFIER=... E2E_REAL_PASSWORD=... npx playwright test e2e/booking-real.spec.js
 *
 * When the backend is absent the test SKIPS with the exact reason, so the
 * default suite stays green without pretending the real path was covered.
 */

const IDENTIFIER = process.env.E2E_REAL_IDENTIFIER || 'amina.kane@example.com'
const PASSWORD = process.env.E2E_REAL_PASSWORD || 'SeedPass123!'

test('real backend — book an activity end to end (no stubs)', async ({ page, request }) => {
  // 1. Is the real backend there?
  let healthy = false
  let healthNote = ''
  try {
    const res = await request.get('/api/health')
    healthy = res.ok()
    healthNote = `GET /api/health -> ${res.status()}`
  } catch (err) {
    healthNote = `GET /api/health threw: ${err.message}`
  }
  test.skip(
    !healthy,
    `Real backend not reachable (${healthNote}). Missing: backend on :8080 + seeded Postgres (docker compose up -d db backend).`,
  )

  // 2. Real login via the actual API (POST /api/auth/login { identifier, password }).
  const login = await request.post('/api/auth/login', { data: { identifier: IDENTIFIER, password: PASSWORD } })
  expect(login.ok(), `login ${IDENTIFIER} -> ${login.status()}`).toBeTruthy()
  const body = await login.json()
  expect(body.token, 'login returned a token').toBeTruthy()

  // 3. Seed the real session the way AuthContext.login does.
  await page.addInitScript(
    ({ token, user }) => {
      localStorage.setItem('roadnet_token', token)
      localStorage.setItem('roadnet_user', JSON.stringify(user))
      localStorage.setItem('portal.sidebar.collapsed', 'expanded')
      localStorage.setItem('portal.tour.seen', '1')
    },
    { token: body.token, user: body.user || body },
  )

  // 4. Drive a real booking from the live catalogue.
  await page.goto('/experiences')
  await expect(page.getByTestId('activities-page')).toBeVisible()

  await page.getByTestId('experience-book').first().click()
  await expect(page.getByTestId('booking-modal')).toBeVisible()

  // Date & time — fixed occurrence is read-only; otherwise pick a real slot.
  await expect(page.getByTestId('booking-step-time')).toBeVisible()
  const fixed = await page.getByTestId('booking-fixed-time').count()
  if (!fixed) {
    await page.locator('[data-testid^="booking-day-"]:not([disabled])').first().click()
    const slots = page.getByTestId('booking-slots')
    await slots.first().waitFor({ state: 'visible' })
    await slots.locator('button').first().click()
  }
  await page.getByTestId('booking-stepper-next').click()

  // Guests
  await expect(page.getByTestId('booking-step-guests')).toBeVisible()
  await page.getByTestId('booking-stepper-next').click()

  // Details
  await expect(page.getByTestId('booking-step-details')).toBeVisible()
  await page.locator('input[autocomplete="name"]').fill(body.user?.displayName || 'Amina Kane')
  await page.locator('input[inputmode="tel"]').fill('0788123456')
  await page.getByTestId('booking-stepper-next').click()

  // Payment — gateway method to avoid depending on a wallet balance.
  await expect(page.getByTestId('booking-step-payment')).toBeVisible()
  const momo = page.getByTestId('booking-method-mobile_money')
  if (await momo.count()) await momo.click()
  await page.getByTestId('booking-stepper-next').click()

  // Confirm
  await expect(page.getByTestId('booking-step-confirm')).toBeVisible()
  await page.getByTestId('booking-stepper-next').click()

  // The real submit must return a server-minted reference.
  await expect(page.getByTestId('booking-confirmation')).toBeVisible({ timeout: 20_000 })
  const reference = await page.getByTestId('booking-reference').innerText()
  expect(reference.trim().length).toBeGreaterThan(0)

  // B2 bug #3 regression guard: booking never redirects to the landing page.
  expect(new URL(page.url()).pathname).toBe('/experiences')
})
