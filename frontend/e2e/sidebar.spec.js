import { test, expect } from '@playwright/test'

/**
 * Measured acceptance for the individual-portal sidebar (Section 1).
 *
 * Everything is read from computed styles / bounding boxes in a real browser at
 * 1280x720, 1366x768 and 1440x900. The largest nav group (Account, four links)
 * is expanded before measuring so the height budget is tested at its worst.
 */

const VIEWPORTS = [
  { name: '1440x900', width: 1440, height: 900 },
  { name: '1280x720', width: 1280, height: 720 },
  { name: '1366x768', width: 1366, height: 768 },
]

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
  }, MEMBER)
  await page.route(
    (url) => url.pathname.startsWith('/api/'),
    (route) => {
      const path = new URL(route.request().url()).pathname
      if (path === '/api/me') return route.fulfill({ json: MEMBER })
      if (path.includes('/listings')) return route.fulfill({ json: [] })
      return route.fulfill({ json: [] })
    },
  )
}

/** Count elements whose computed colour resolves to a saturated purple/violet. */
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
      // Near-neutral greys with a tiny channel cast must not be read as purple.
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
        if (h !== null && h >= 235 && h <= 305) {
          count += 1
          break
        }
      }
    }
    return count
  })
}

test.describe('individual portal sidebar — measured', () => {
  for (const vp of VIEWPORTS) {
    test(`no-scroll in both states, brand logo and white surface @ ${vp.name}`, async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height })
      await authAs(page)
      await page.goto('/discover')

      const sidebar = page.getByTestId('portal-sidebar')
      const nav = page.getByTestId('sidebar-nav')
      await expect(sidebar).toBeVisible()
      await page.evaluate(() => (document.fonts ? document.fonts.ready : Promise.resolve()))

      const measure = async (label) => {
        const width = await sidebar.evaluate((el) => Math.round(el.getBoundingClientRect().width))
        const m = await nav.evaluate((el) => ({ scrollHeight: el.scrollHeight, clientHeight: el.clientHeight }))
        console.log(`[measure][sidebar][${vp.name}][${label}] width=${width}px nav.scrollHeight=${m.scrollHeight} nav.clientHeight=${m.clientHeight}`)
        expect(
          m.scrollHeight,
          `${label} ${vp.name}: ${m.scrollHeight} vs ${m.clientHeight}`,
        ).toBeLessThanOrEqual(m.clientHeight)
        return { width, ...m }
      }

      // Desktop boots expanded with icon + text on every link.
      await expect(sidebar).toHaveCSS('width', '248px')

      // Expand the largest group (Account, four sub-links) before measuring.
      const accountGroup = page.locator('[data-testid="sidebar-group"][data-group="account"]')
      await expect(accountGroup).toHaveAttribute('aria-expanded', 'false')
      await accountGroup.click()
      await expect(accountGroup).toHaveAttribute('aria-expanded', 'true')
      await expect(page.getByTestId('sidebar-group-account')).toBeVisible()
      const expanded = await measure('expanded')

      // Whole sidebar fits the viewport (user menu fully inside).
      const box = await sidebar.boundingBox()
      expect(Math.round(box.y)).toBeGreaterThanOrEqual(0)
      expect(Math.round(box.y + box.height)).toBeLessThanOrEqual(vp.height)

      // It is the landing brand logo (RoadNetLogoSvg mark + ROAD.rw wordmark).
      await expect(page.getByTestId('sidebar-logo').locator('svg').first()).toBeVisible()
      await expect(page.getByTestId('sidebar-logo')).toContainText('ROAD.rw')

      // White surface.
      const bg = await sidebar.evaluate((el) => getComputedStyle(el).backgroundColor)
      expect(bg).toBe('rgb(255, 255, 255)')

      // Accent check — nothing in the portal is purple.
      expect(await purpleCount(page)).toBe(0)

      await page.screenshot({ path: `e2e/screenshots/sidebar-${vp.name}.png` })

      // Collapsed (icons only, tooltips) is user-initiated and still scroll-free.
      await page.getByRole('button', { name: 'Collapse sidebar' }).click()
      await expect(sidebar).toHaveCSS('width', '72px')
      const collapsed = await measure('collapsed')
      expect(expanded.width).toBeGreaterThan(collapsed.width)
    })
  }

  test('only one group is open at a time', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await authAs(page)
    await page.goto('/discover')

    const discover = page.locator('[data-testid="sidebar-group"][data-group="discover"]')
    const account = page.locator('[data-testid="sidebar-group"][data-group="account"]')
    await expect(discover).toHaveAttribute('aria-expanded', 'true')

    await account.click()
    await expect(account).toHaveAttribute('aria-expanded', 'true')
    await expect(discover).toHaveAttribute('aria-expanded', 'false')
    await expect(page.getByTestId('sidebar-group-discover')).toHaveCount(0)
  })

  test('desktop boots expanded, ignores stale key, toggles both ways and persists @1440x900', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await authAs(page)
    // A stale, *unversioned* value in the old key must NOT collapse the desktop rail.
    await page.addInitScript(() => localStorage.setItem('portal.sidebar.collapsed', 'collapsed'))
    await page.goto('/discover')

    const sidebar = page.getByTestId('portal-sidebar')
    const nav = page.getByTestId('sidebar-nav')
    await expect(sidebar).toBeVisible()

    const measure = async (label) => {
      const width = await sidebar.evaluate((el) => Math.round(el.getBoundingClientRect().width))
      const m = await nav.evaluate((el) => ({ scrollHeight: el.scrollHeight, clientHeight: el.clientHeight }))
      console.log(`[measure][sidebar-persist][${label}] width=${width}px nav.scrollHeight=${m.scrollHeight} nav.clientHeight=${m.clientHeight}`)
      expect(m.scrollHeight, `${label}: ${m.scrollHeight} vs ${m.clientHeight}`).toBeLessThanOrEqual(m.clientHeight)
      return { width, ...m }
    }

    // Boots expanded with icon + text despite the stale stored value.
    await expect(sidebar).toHaveCSS('width', '248px')
    await expect(page.getByRole('button', { name: 'Collapse sidebar' })).toBeVisible()
    const expanded = await measure('expanded')

    // Collapse → icons only with tooltips, still scroll-free.
    await page.getByRole('button', { name: 'Collapse sidebar' }).click()
    await expect(sidebar).toHaveCSS('width', '72px')
    const collapsed = await measure('collapsed')
    expect(expanded.width).toBeGreaterThan(collapsed.width)

    // Reload → the member's choice is honoured (new, versioned record).
    await page.reload()
    await expect(sidebar).toHaveCSS('width', '72px')

    // Expand again → that choice persists too.
    await page.getByRole('button', { name: 'Expand sidebar' }).click()
    await expect(sidebar).toHaveCSS('width', '248px')
    await page.reload()
    await expect(sidebar).toHaveCSS('width', '248px')

    await page.screenshot({ path: 'e2e/screenshots/sidebar-collapse-1440x900.png' })
  })

  test('active sub-link is accent-red', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await authAs(page)
    await page.goto('/discover')

    const activeLink = page
      .getByTestId('sidebar-group-discover')
      .locator('a')
      .first()
    await expect(activeLink).toHaveAttribute('aria-current', 'page')
    const color = await activeLink.evaluate((el) => getComputedStyle(el).color)
    expect(color).toBe('rgb(194, 23, 39)')
  })

  test('Road Manager group is marked locked until Platinum', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await authAs(page)
    await page.goto('/discover')

    const group = page.locator('[data-testid="sidebar-group"][data-group="roadmanager"]')
    await expect(group).toBeVisible()
    // A Free member sees the feature but with a lock that names the needed plan.
    await expect(group).toHaveAttribute('title', 'Road Manager — needs platinum')
    expect(await purpleCount(page)).toBe(0)

    // A Platinum member sees the same entry unlocked. Override /api/me too: the
    // session is hydrated from it, so localStorage alone is not enough.
    const paid = { ...MEMBER, subscriptionTier: 'PLATINUM' }
    await page.addInitScript((user) => {
      localStorage.setItem('roadnet_user', JSON.stringify(user))
    }, paid)
    await page.route('**/api/me', (route) => route.fulfill({ json: paid }))
    await page.reload()
    await expect(group).not.toHaveAttribute('title', /needs platinum/)
  })

  test('Road Manager group lists all nine sections and deep-links them', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await authAs(page)
    await page.goto('/road-manager?tab=events')

    const group = page.getByTestId('sidebar-group-roadmanager')
    await expect(group).toBeVisible()
    for (const name of [
      'Overview', 'Managed profiles', 'Requests', 'Activity log',
      'My events', 'Create event', 'Attendees and check-in', 'Chat suggestions', 'Earnings',
    ]) {
      await expect(group.getByRole('link', { name })).toBeVisible()
    }
    await expect(group.getByRole('link')).toHaveCount(9)
    // Deep-linking a new tab marks that link active inside the same group.
    await expect(group.getByRole('link', { name: 'My events' })).toHaveAttribute('aria-current', 'page')
    expect(await purpleCount(page)).toBe(0)

    console.log('[measure][sidebar][road-manager] links=9')
  })

  test('Road Manager group at 1280x720 stays usable (nav scrolls, user menu pinned)', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 })
    await authAs(page)
    await page.goto('/road-manager?tab=events')

    const sidebar = page.getByTestId('portal-sidebar')
    const nav = page.getByTestId('sidebar-nav')
    await expect(sidebar).toBeVisible()
    await expect(page.getByTestId('sidebar-group-roadmanager').getByRole('link')).toHaveCount(9)

    const m = await nav.evaluate((el) => ({
      scrollHeight: el.scrollHeight,
      clientHeight: el.clientHeight,
      overflowY: getComputedStyle(el).overflowY,
    }))
    const box = await sidebar.boundingBox()
    console.log(
      `[measure][sidebar][road-manager][1280x720] nav.scrollHeight=${m.scrollHeight} ` +
      `nav.clientHeight=${m.clientHeight} overflowY=${m.overflowY} sidebarBottom=${Math.round(box.y + box.height)}`,
    )
    // The full sidebar (brand + user menu) still fits the viewport; the nav
    // scrolls within itself when the nine links exceed the height budget.
    expect(Math.round(box.y + box.height)).toBeLessThanOrEqual(720)
    expect(m.scrollHeight <= m.clientHeight || m.overflowY === 'auto').toBeTruthy()
  })
})
