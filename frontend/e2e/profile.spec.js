import { test, expect } from '@playwright/test'
import { mockPortalSocket } from './helpers/mockSocket.js'

/**
 * Section 6 — My Profile. Measured acceptance.
 *
 * One page, not tabs. A single centred circular portrait (no cover banner, no
 * watermark). The wallet Withdraw / Discounts actions expand inline regions —
 * never a dialog. The five hard product rules the page must honour are also
 * measured here: the completeness meter, the interest limit, the referral
 * "Copied" confirmation, the typed delete confirmation, and the page staying
 * white with no oversized red or gradient surfaces.
 */

// 1x1 transparent PNG used as the member portrait so exactly one <img> renders.
const PIXEL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII='

const MEMBER = {
  id: 'e2e-member',
  username: 'e2e',
  displayName: 'E2E Member',
  email: 'e2e@example.com',
  role: 'USER',
  accountType: 'MEMBER',
  profileCompleted: true,
  verified: true,
  gender: 'MALE',
  dob: '1995-04-01',
  country: 'Rwanda',
  city: 'Kigali',
  languages: ['English', 'Kinyarwanda'],
  profileImage: PIXEL,
}

const PROFILE = {
  preference: {
    interests: ['Music', 'Travel'],
    intentions: ['FRIENDSHIP'],
    geoScopes: ['LOCAL'],
  },
  connectionStats: { connections: 12 },
  moments: [{ id: 'm1' }, { id: 'm2' }],
  badges: [],
}

async function authAs(page, member = MEMBER) {
  await mockPortalSocket(page)
  await page.addInitScript((user) => {
    localStorage.setItem('roadnet_token', 'e2e-token')
    localStorage.setItem('roadnet_user', JSON.stringify(user))
    localStorage.setItem('portal.sidebar.collapsed', 'expanded')
    localStorage.setItem('portal.tour.seen', '1')
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: () => Promise.resolve() },
    })
  }, member)

  await page.route(
    (url) => url.pathname.startsWith('/api/'),
    (route) => {
      const path = new URL(route.request().url()).pathname
      if (path === '/api/me') return route.fulfill({ json: member })
      if (path === '/api/me/profile') return route.fulfill({ json: PROFILE })
      if (path === '/api/rewards/badges') return route.fulfill({ json: [] })
      if (path === '/api/interests') return route.fulfill({ json: [{ id: 'i1', name: 'Music' }, { id: 'i2', name: 'Cooking' }] })
      if (path === '/api/languages') return route.fulfill({ json: [{ id: 'en', name: 'English' }, { id: 'fr', name: 'French' }] })
      if (path.includes('/trust')) return route.fulfill({ json: { score: 70, level: 'Good' } })
      return route.fulfill({ json: {} })
    },
  )
}

async function oversizedRedCount(page) {
  return page.evaluate(() => {
    const root = document.querySelector('[data-testid="profile-page"]') || document
    const rgb = (c) => {
      const m = c.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/)
      return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null
    }
    let count = 0
    for (const el of root.querySelectorAll('*')) {
      const [r, g, b] = rgb(getComputedStyle(el).backgroundColor) || []
      if (r === undefined) continue
      const isRed = r > 150 && r > g + 60 && r > b + 60
      if (!isRed) continue
      const rect = el.getBoundingClientRect()
      if (rect.width * rect.height > 30000) count += 1
    }
    return count
  })
}

async function largeGradientCount(page) {
  return page.evaluate(() => {
    const root = document.querySelector('[data-testid="profile-page"]') || document
    let count = 0
    for (const el of root.querySelectorAll('*')) {
      const bg = getComputedStyle(el).backgroundImage
      if (!bg || !bg.includes('gradient')) continue
      const rect = el.getBoundingClientRect()
      if (rect.width * rect.height > 10000) count += 1
    }
    return count
  })
}

test.describe('profile — measured', () => {
  test('one page, one circular portrait, inline wallet panels @1440x900', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await authAs(page)

    const consoleErrors = []
    const failedRequests = []
    page.on('console', (msg) => { if (msg.type() === 'error') consoleErrors.push(msg.text()) })
    page.on('requestfailed', (req) => { if (!req.url().includes('/favicon')) failedRequests.push(req.url()) })

    await page.goto('/profile')
    await expect(page.getByRole('heading', { name: 'My profile' })).toBeVisible()

    // --- one page: no tabs ---
    expect(await page.getByRole('tab').count()).toBe(0)
    expect(await page.getByRole('tablist').count()).toBe(0)

    // --- sections all live on the one page ---
    await expect(page.getByTestId('profile-completeness')).toBeVisible()
    await expect(page.getByText('My interests', { exact: false }).first()).toBeVisible()
    await expect(page.getByText('My intentions', { exact: false }).first()).toBeVisible()
    await expect(page.getByText('Languages', { exact: false }).first()).toBeVisible()
    await expect(page.getByText('Verification', { exact: false }).first()).toBeVisible()

    // --- single circular portrait, no cover banner / watermark ---
    await expect(page.getByTestId('profile-portrait')).toBeVisible()
    expect(await page.getByTestId('profile-portrait').locator('img').count()).toBe(1)
    expect(await page.getByText('Change background', { exact: false }).count()).toBe(0)

    // --- completeness meter is a real percentage ---
    await expect(page.getByTestId('completeness-percent')).toHaveText(/\d+%/)
    expect(await page.getByTestId('completeness-percent').textContent()).toMatch(/^\d{1,3}%$/)

    // --- interest limit is stated, and it is the documented 12 ---
    await expect(page.getByText('up to 12', { exact: false })).toBeVisible()

    // --- referral copy confirms in place ---
    await page.getByTestId('profile-referral-copy').click()
    await expect(page.getByTestId('profile-referral-copy')).toContainText('Copied')

    // --- wallet Withdraw opens inline; no dialog ---
    await page.getByTestId('profile-withdraw').click()
    await expect(page.getByTestId('money-panel')).toBeVisible()
    await expect(page.getByTestId('money-panel')).toHaveAttribute('data-mode', 'withdraw')
    expect(await page.getByRole('dialog').count()).toBe(0)
    await page.getByTestId('money-close').click()
    await expect(page.getByTestId('money-panel')).toHaveCount(0)

    // --- Discounts opens inline; no dialog ---
    await page.getByTestId('profile-discounts').click()
    await expect(page.getByTestId('discounts-panel')).toBeVisible()
    expect(await page.getByRole('dialog').count()).toBe(0)

    // --- surfaces + palette ---
    expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe('rgb(255, 255, 255)')
    expect(await oversizedRedCount(page)).toBe(0)
    expect(await largeGradientCount(page)).toBe(0)

    console.log(`[measure][profile][1440x900] consoleErrors=${consoleErrors.length} failedRequests=${failedRequests.length}`)
    expect(consoleErrors).toEqual([])
    expect(failedRequests).toEqual([])
    await page.screenshot({ path: 'e2e/screenshots/profile-1440x900.png', fullPage: true })
  })

  test('typed delete confirmation gates account deletion @1440x900', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await authAs(page)
    await page.goto('/profile')
    await expect(page.getByRole('heading', { name: 'My profile' })).toBeVisible()

    await page.getByTestId('account-delete-open').click()
    await expect(page.getByTestId('account-delete-panel')).toBeVisible()

    // Wrong word: the panel stays open and nothing is deleted.
    await page.getByTestId('account-delete-input').fill('delete')
    await page.getByTestId('account-delete-confirm').click()
    await expect(page.getByTestId('account-delete-panel')).toBeVisible()

    // Exact word: the request goes through and the member is signed out.
    await page.getByTestId('account-delete-input').fill('DELETE')
    await page.getByTestId('account-delete-confirm').click()
    await expect(page.getByTestId('account-delete-panel')).toHaveCount(0, { timeout: 10000 })
  })

  test('portrait falls back gracefully when the photo is broken @1024x768', async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 768 })
    await authAs(page, { ...MEMBER, profileImage: 'https://broken.invalid/does-not-exist.png' })
    await page.goto('/profile')
    await expect(page.getByRole('heading', { name: 'My profile' })).toBeVisible()

    // The <img> is removed once it errors; the placeholder icon remains.
    await expect(page.getByTestId('profile-portrait').locator('img')).toHaveCount(0, { timeout: 10000 })
    await expect(page.getByTestId('profile-portrait')).toBeVisible()
  })

  test('single column, no horizontal overflow @390x844', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await authAs(page)
    await page.goto('/profile')
    await expect(page.getByRole('heading', { name: 'My profile' })).toBeVisible()

    const stats = page.getByTestId('profile-stats')
    await stats.scrollIntoViewIfNeeded()
    expect(await stats.evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(' ').filter(Boolean).length)).toBe(2)

    const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth)
    const clientWidth = await page.evaluate(() => document.documentElement.clientWidth)
    expect(scrollWidth).toBeLessThanOrEqual(clientWidth + 1)

    await page.screenshot({ path: 'e2e/screenshots/profile-390x844.png', fullPage: true })
  })
})
