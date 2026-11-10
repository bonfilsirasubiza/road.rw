import { test, expect } from '@playwright/test'

/**
 * Measured acceptance for the global topbar search + /search page (Section 2).
 *
 * All numbers (font sizes, overflow, counts, stored recents) are read from a
 * real browser session at 1440x900 on the live /discover and /search routes.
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

async function authAs(page) {
  await page.addInitScript((user) => {
    localStorage.setItem('roadnet_token', 'e2e-token')
    localStorage.setItem('roadnet_user', JSON.stringify(user))
    localStorage.setItem('portal.sidebar.collapsed', 'expanded')
    localStorage.setItem('portal.tour.seen', '1')
    localStorage.removeItem('roadnet:recent-searches')
  }, MEMBER)
  await page.route(
    (url) => url.pathname.startsWith('/api/'),
    (route) => {
      const path = new URL(route.request().url()).pathname
      if (path === '/api/me') return route.fulfill({ json: MEMBER })
      return route.fulfill({ json: [] })
    },
  )
}

function topbarSearch(page) {
  return page.locator('header').locator('input[role="combobox"]').first()
}

test.describe('global topbar search — measured', () => {
  test('typing shows a grouped, highlighted dropdown that never scrolls', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await authAs(page)
    await page.goto('/discover')

    const input = topbarSearch(page)
    await expect(input).toBeVisible()
    await input.click()
    await input.fill('well')

    const dropdown = page.getByTestId('search-dropdown')
    await expect(dropdown).toBeVisible()

    // Grouped results with bold matched text.
    await expect(page.getByTestId('search-group-heading').first()).toBeVisible()
    const bold = dropdown.locator('mark').first()
    await expect(bold).toBeVisible()
    expect((await bold.textContent()).toLowerCase()).toBe('well')

    // Fixed filter chips (All, People, Activities, Events, Communities, Market).
    await expect(page.getByTestId('search-filter-chip')).toHaveCount(6)

    // Typography + no inner overflow.
    const metrics = await page.evaluate(() => {
      const px = (el) => (el ? getComputedStyle(el).fontSize : null)
      const dd = document.querySelector('[data-testid="search-dropdown"]')
      const cs = getComputedStyle(dd)
      return {
        searchFor: px(document.querySelector('[data-testid="search-for-row"]')),
        groupHeading: px(document.querySelector('[data-testid="search-group-heading"]')),
        rowTitle: px(document.querySelector('[data-testid="search-row-title"]')),
        rowSubtitle: px(document.querySelector('[data-testid="search-row-subtitle"]')),
        chip: px(document.querySelector('[data-testid="search-filter-chip"]')),
        overflowY: cs.overflowY,
        scrollHeight: dd.scrollHeight,
        clientHeight: dd.clientHeight,
      }
    })
    expect(metrics.searchFor).toBe('13px')
    expect(metrics.groupHeading).toBe('11px')
    expect(metrics.rowTitle).toBe('13px')
    expect(metrics.rowSubtitle).toBe('12px')
    expect(metrics.chip).toBe('12px')
    expect(['visible', 'hidden']).toContain(metrics.overflowY)
    expect(
      metrics.scrollHeight,
      `dropdown scrollHeight ${metrics.scrollHeight} vs clientHeight ${metrics.clientHeight}`,
    ).toBeLessThanOrEqual(metrics.clientHeight)

    await page.screenshot({ path: 'e2e/screenshots/topbar-search-typed-1440x900.png' })
  })

  test('empty focus shows recent + trending + quick actions', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await authAs(page)
    await page.goto('/discover')

    const input = topbarSearch(page)
    await input.click()

    await expect(page.getByTestId('search-heading-trending')).toBeVisible()
    await expect(page.getByTestId('search-quick-actions')).toBeVisible()
    await expect(page.getByTestId('search-quick-moment')).toBeVisible()
    await expect(page.getByTestId('search-quick-friend')).toBeVisible()

    await page.screenshot({ path: 'e2e/screenshots/topbar-search-empty-1440x900.png' })
  })

  test('Escape closes and the clear button empties the field', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await authAs(page)
    await page.goto('/discover')

    const input = topbarSearch(page)
    await input.click()
    await input.fill('well')
    await expect(page.getByTestId('search-dropdown')).toBeVisible()

    await input.press('Escape')
    await expect(page.getByTestId('search-dropdown')).toBeHidden()

    await input.fill('well')
    await expect(page.getByTestId('search-dropdown')).toBeVisible()
    await page.getByTestId('search-clear').first().click()
    await expect(input).toHaveValue('')
  })

  test('Enter navigates to /search, saves the term and can remove it', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await authAs(page)
    await page.goto('/discover')

    const input = topbarSearch(page)
    await input.click()
    await input.fill('well')
    await input.press('Enter')

    await expect(page).toHaveURL(/\/search\?q=well/)
    await expect(page.getByTestId('search-results')).toBeVisible()
    await expect(page.getByTestId('search-results-tab').first()).toBeVisible()

    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('roadnet:recent-searches') || '[]'))
    expect(stored).toContain('well')

    // Re-open the dropdown and clear the retained term to reveal recents, then remove it.
    const input2 = topbarSearch(page)
    await input2.click()
    await expect(page.getByTestId('search-dropdown')).toBeVisible()
    await page.getByTestId('search-clear').first().click()
    await expect(page.getByTestId('search-recent-row').first()).toBeVisible()
    await page.getByTestId('search-recent-remove').first().click()
    const after = await page.evaluate(() => JSON.parse(localStorage.getItem('roadnet:recent-searches') || '[]'))
    expect(after).not.toContain('well')

    await page.screenshot({ path: 'e2e/screenshots/topbar-search-results-1440x900.png' })
  })

  test('/search filter tabs narrow the results', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await authAs(page)
    await page.goto('/search?q=well')

    await expect(page.getByTestId('search-results')).toBeVisible()
    const items = page.getByTestId('search-result-item')
    await expect(items.first()).toBeVisible({ timeout: 10000 })
    const total = await items.count()
    expect(total).toBeGreaterThan(0)

    await page.locator('[data-testid="search-results-tab"][data-tab="people"]').click()
    const people = await items.count()
    expect(people).toBeLessThanOrEqual(total)
  })
})
