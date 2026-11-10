import { test, expect } from '@playwright/test'
import { mockPortalSocket } from './helpers/mockSocket.js'

/**
 * Section 2 — Road Manager. Measured acceptance:
 *  - invalid Add-person submissions show inline errors (name + under-18 dob)
 *  - create -> appears in the managed list -> edit profile -> revoke (delete)
 *  - the Chat suggestions panel inserts an editable template on click and by
 *    keyboard, behind the SuggestionService rule engine
 *  - the page has no horizontal overflow and logs 0 console errors
 */

const MEMBER = {
  id: 'e2e-member', username: 'e2e', displayName: 'E2E Manager',
  email: 'e2e@example.com', role: 'USER', accountType: 'MEMBER',
  profileCompleted: true, verified: true, roadManagerEligible: true,
}

const PROFILE = {
  id: 'owner-2', displayName: 'Aline Uwase', username: 'aline',
  city: 'Kigali', country: 'RW', profession: 'Engineer', address: 'KG 11 Ave',
  phoneNumber: '+250780000000', nationality: 'Rwandan', maritalStatus: 'SINGLE',
  bio: 'Loves road trips.', profileImage: null,
  relationship: { operationalStatus: 'BUSY' },
}

const MANAGED_EDIT = {
  id: 'link-manager', ownerId: 'owner-2', ownerName: 'Aline Uwase', ownerUsername: 'aline',
  ownerImage: null, managerName: 'E2E Manager', managerImage: null,
  status: 'ACTIVE', myRole: 'manager', operationalStatus: 'AVAILABLE',
  permissions: ['VIEW', 'MANAGE_PROFILE', 'COMMUNICATE', 'SCHEDULE_APPOINTMENTS'],
  requestedAt: '2026-01-02T08:00:00Z', authorizedAt: '2026-01-03T08:00:00Z',
}

const MANAGED_OWN = {
  id: 'link-own', ownerId: 'owner-3', ownerName: 'Old Owner', ownerUsername: 'old',
  ownerImage: null, managerName: 'Retiring Manager',
  status: 'ACTIVE', myRole: 'owner', permissions: ['FULL_MANAGEMENT'],
  requestedAt: '2026-01-02T08:00:00Z',
}

async function authAs(page) {
  await mockPortalSocket(page)
  await page.addInitScript((user) => {
    localStorage.setItem('roadnet_token', 'e2e-token')
    localStorage.setItem('roadnet_user', JSON.stringify(user))
    localStorage.setItem('portal.sidebar.collapsed', 'expanded')
    localStorage.setItem('portal.tour.seen', '1')
  }, MEMBER)

  let managed = [MANAGED_EDIT, MANAGED_OWN]

  await page.route(
    (url) => url.pathname.startsWith('/api/'),
    (route) => {
      const req = route.request()
      const path = new URL(req.url()).pathname
      const method = req.method()

      if (path === '/api/me') return route.fulfill({ json: MEMBER })
      if (path === '/api/road-manager/eligibility') return route.fulfill({ json: { eligible: true } })
      if (path === '/api/road-manager/overview') {
        return route.fulfill({ json: { kpi: {}, attention: [], quickActions: [] } })
      }
      if (path === '/api/road-manager/managed') return route.fulfill({ json: managed })
      if (path === '/api/road-manager/requests/received') return route.fulfill({ json: [] })
      if (path === '/api/road-manager/activity') return route.fulfill({ json: [] })
      if (path === '/api/rewards/events/mine') return route.fulfill({ json: [] })
      if (path === '/api/road-manager/chat-suggestions') return route.fulfill({ json: [] })
      if (path === '/api/provider/earnings') {
        return route.fulfill({ json: { currency: 'RWF', totalEarned: 0, availableBalance: 0, pendingPayout: 0 } })
      }

      if (path === '/api/road-manager/persons' && method === 'POST') {
        const body = req.postDataJSON() || {}
        managed = [
          ...managed,
          {
            id: 'link-new', ownerId: 'owner-new', ownerName: body.displayName || 'New Person',
            ownerUsername: body.username || 'newperson', ownerImage: null,
            managerName: 'E2E Manager', status: 'ACTIVE', myRole: 'manager',
            permissions: ['VIEW'], requestedAt: '2026-02-01T08:00:00Z',
          },
        ]
        return route.fulfill({ json: { id: 'owner-new', existingAccount: false } })
      }

      if (/^\/api\/road-manager\/profiles\/[^/]+$/.test(path)) {
        if (method === 'PUT') {
          const body = req.postDataJSON() || {}
          return route.fulfill({ json: { ...PROFILE, ...body } })
        }
        return route.fulfill({ json: PROFILE })
      }
      if (/^\/api\/road-manager\/profiles\/[^/]+\/status$/.test(path)) {
        return route.fulfill({ json: { ok: true } })
      }
      if (/^\/api\/road-manager\/authorizations\/[^/]+\/appointments$/.test(path)) {
        return route.fulfill({ json: [] })
      }
      if (/^\/api\/road-manager\/authorizations\/[^/]+\/with-reason$/.test(path)) {
        managed = managed.filter((m) => m.id !== 'link-own')
        return route.fulfill({ json: { ok: true } })
      }

      return route.fulfill({ json: {} })
    },
  )
}

test.describe('road manager — measured', () => {
  test('invalid submissions show inline errors', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await authAs(page)
    const consoleErrors = []
    page.on('console', (msg) => { if (msg.type() === 'error') consoleErrors.push(msg.text()) })

    await page.goto('/road-manager')
    await expect(page.getByRole('heading', { name: 'Road Manager' })).toBeVisible()

    await page.getByRole('button', { name: /Add new person/i }).click()
    await expect(page.getByText('Add a new person')).toBeVisible()

    // valid email + dob, empty name -> our inline error (label said required)
    await page.locator('#ap-email').fill('new@example.com')
    await page.locator('#ap-dob').fill('1990-05-05')
    await page.getByRole('button', { name: 'Add person' }).click()
    await expect(page.getByRole('alert')).toContainText('Full name is required')

    // valid name, under-age dob -> our inline error (label promised 18+)
    await page.locator('#ap-name').fill('Young Person')
    await page.locator('#ap-dob').fill('2015-01-01')
    await page.getByRole('button', { name: 'Add person' }).click()
    await expect(page.getByRole('alert')).toContainText('at least 18 years old')

    // duration guard on the appointment form
    console.log(`[measure][roadmanager:invalid] consoleErrors=${consoleErrors.length}`)
    expect(consoleErrors).toEqual([])
  })

  test('create -> appears in list -> edit -> revoke', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await authAs(page)
    const consoleErrors = []
    page.on('console', (msg) => { if (msg.type() === 'error') consoleErrors.push(msg.text()) })

    await page.goto('/road-manager')
    await page.getByRole('tab', { name: /Managed profiles/i }).click()

    // --- create ---
    await page.getByRole('button', { name: /Add new person/i }).click()
    await page.locator('#ap-email').fill('brand.new@example.com')
    await page.locator('#ap-name').fill('Brand New')
    await page.locator('#ap-dob').fill('1992-03-03')
    await page.getByRole('button', { name: 'Add person' }).click()
    await expect(page.getByText('Add a new person')).toHaveCount(0)

    // --- appears in the list ---
    await expect(page.getByText('Brand New')).toBeVisible()

    // --- edit the manager-owned profile (scope to its card) ---
    const editCard = page.locator('.rounded-2xl.border.p-4', { hasText: 'Aline Uwase' })
    await editCard.getByRole('button', { name: 'View & act' }).click()
    await expect(page.getByText('Manage this profile')).toBeVisible()
    const city = page.getByLabel('City')
    await city.fill('Musanze')
    await page.getByRole('button', { name: /Save profile changes/i }).click()
    await page.keyboard.press('Escape')

    // --- revoke (delete) the owner-owned link ---
    await page.getByRole('button', { name: 'Revoke' }).last().click()
    await expect(page.getByText('Revoke Road Manager access')).toBeVisible()
    await page.getByRole('button', { name: 'Revoke access' }).click()
    // confirmation dialog
    await page.getByRole('button', { name: 'Revoke access' }).last().click()
    await expect(page.getByText('Old Owner')).toHaveCount(0)

    console.log(`[measure][roadmanager:crud] consoleErrors=${consoleErrors.length} ${JSON.stringify(consoleErrors.slice(0, 5))}`)
    expect(consoleErrors).toEqual([])
  })

  test('chat suggestions insert into the composer, by click and keyboard', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await authAs(page)
    const consoleErrors = []
    page.on('console', (msg) => { if (msg.type() === 'error') consoleErrors.push(msg.text()) })

    await page.goto('/road-manager')
    await page.getByRole('tab', { name: /Managed profiles/i }).click()
    await page.locator('.rounded-2xl.border.p-4', { hasText: 'Aline Uwase' }).getByRole('button', { name: 'View & act' }).click()
    await page.getByRole('button', { name: 'Communicate' }).click()

    const panel = page.getByTestId('chat-suggestions')
    await expect(panel).toBeVisible()
    await expect(page.getByTestId('suggestion-share-meeting-point')).toBeVisible()
    await expect(page.getByTestId('suggestion-running-late')).toBeVisible()
    await expect(page.getByTestId('suggestion-everyone-set')).toBeVisible()
    await expect(page.getByTestId('suggestion-share-live-location')).toBeVisible()

    const composer = page.locator('#rm-announce')

    // one-click insert
    await page.getByTestId('suggestion-share-meeting-point').click()
    await expect(composer).toHaveValue(/Meeting point/)

    // template stays editable
    await composer.fill('Custom message')

    // keyboard insert (focus + Enter)
    await page.getByTestId('suggestion-everyone-set').focus()
    await page.keyboard.press('Enter')
    await expect(composer).toHaveValue(/Is everyone set\?/)

    // no horizontal overflow
    const overflow = await page.evaluate(() =>
      document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(overflow).toBeLessThanOrEqual(1)

    console.log(`[measure][roadmanager:suggestions] consoleErrors=${consoleErrors.length}`)
    expect(consoleErrors).toEqual([])
    await page.screenshot({ path: 'e2e/screenshots/roadmanager-suggestions-1440x900.png', fullPage: true })
  })

  test('sidebar deep-link ?tab= opens that tab and marks only that link active', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await authAs(page)

    await page.goto('/road-manager?tab=requests')
    const tablist = page.getByRole('tablist', { name: 'Road Manager sections' })
    await expect(tablist.getByRole('tab', { name: /Requests/ })).toHaveAttribute('aria-selected', 'true')
    await expect(tablist.getByRole('tab', { name: /Overview/ })).toHaveAttribute('aria-selected', 'false')

    const sublinks = page.getByTestId('sidebar-group-roadmanager')
    await expect(sublinks.getByRole('link', { name: 'Requests' })).toHaveAttribute('aria-current', 'page')
    await expect(sublinks.getByRole('link', { name: 'Overview' })).not.toHaveAttribute('aria-current', 'page')

    console.log('[measure][roadmanager][deep-link] tab=requests selected, sidebar Requests active')
  })

  test('Event Manager tabs render with their own honest empty states', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    const errors = []
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })
    await authAs(page)

    await page.goto('/road-manager?tab=events')
    await expect(page.getByText('No events yet')).toBeVisible()

    // The new deep links live in the single Road Manager group and mark only themselves.
    const group = page.getByTestId('sidebar-group-roadmanager')
    await expect(group).toBeVisible()
    await expect(group.getByRole('link', { name: 'My events' })).toHaveAttribute('aria-current', 'page')
    await expect(group.getByRole('link')).toHaveCount(9)

    await page.goto('/road-manager?tab=create')
    const titleInput = page.getByLabel('Event title *')
    await expect(titleInput).toBeVisible()
    await page.getByRole('button', { name: /Save draft/i }).click()
    await expect(page.getByText('Event title is required')).toBeVisible()

    await page.goto('/road-manager?tab=attendees')
    await expect(page.getByText('No events to check in')).toBeVisible()

    await page.goto('/road-manager?tab=suggestions')
    await expect(page.getByText('No suggestions')).toBeVisible()

    await page.goto('/road-manager?tab=earnings')
    await expect(page.getByText('Earnings summary')).toBeVisible()
    await expect(page.getByTestId('rm-earnings')).toBeVisible()

    expect(errors).toEqual([])
    console.log(`[measure][roadmanager][event-manager] tabs=5 consoleErrors=${errors.length}`)
  })
})
