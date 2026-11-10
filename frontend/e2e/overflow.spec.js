import { test, expect } from '@playwright/test'

/**
 * No-scroll verification for the setup wizard and the login page.
 *
 * At 1280x720, 1366x768 and 1440x900 it walks every setup step and asserts that
 *   • the document never scrolls,
 *   • the wizard body (.rd-step-body) never scrolls,
 *   • no non-overlay element with overflow-y auto/scroll overflows, and
 *   • the active step's content is not silently clipped (scrollHeight fits).
 *
 * A failing step means it must be re-laid-out — never hidden behind overflow.
 */

const VIEWPORTS = [
  { name: '1280x720', width: 1280, height: 720 },
  { name: '1366x768', width: 1366, height: 768 },
  { name: '1440x900', width: 1440, height: 900 },
]

const STEPS = ['photo', 'personal', 'interests', 'preferences', 'languages', 'review']

// Sub-pixel rounding tolerance: a 1-2px scrollHeight/clientHeight delta with an
// overflow:hidden container produces no scrollbar and clips nothing visible.
const EPS = 2

// A tiny 1x1 transparent GIF used as the pre-filled profile photo.
const TINY =
  'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7'

const DRAFT = {
  bio: 'Testing the wizard.',
  gender: 'FEMALE',
  dob: '1995-01-01',
  whatBringsYouHere: 'FRIENDSHIP',
  interests: ['Music', 'Travel', 'Food'],
  newInterest: '',
  preferences: {
    intentions: ['FRIENDSHIP'],
    geoScopes: ['LOCAL'],
    diasporaLive: '',
    diasporaOrigin: '',
    diasporaConnect: '',
    intercontinentalMode: '',
  },
  chosenLanguages: ['English'],
  photos: { photo1: { dataUrl: TINY, status: 'verified', score: 99 } }
}

const USER = {
  id: 1,
  username: 'e2e-member',
  displayName: 'E2E Member',
  email: 'e2e@example.com',
  role: 'USER',
  accountType: 'INDIVIDUAL',
  profileCompleted: false,
  mustChangePassword: false,
}

async function seedAuth(page) {
  await page.addInitScript((draft) => {
    localStorage.setItem('roadnet_token', 'e2e-token')
    localStorage.setItem(
      'roadnet_user',
      JSON.stringify({
        id: 1,
        username: 'e2e-member',
        displayName: 'E2E Member',
        email: 'e2e@example.com',
        role: 'USER',
        accountType: 'INDIVIDUAL',
        profileCompleted: false,
        mustChangePassword: false,
      }),
    )
    localStorage.setItem('roadnet_setup_draft', JSON.stringify(draft))
  }, DRAFT)
}

/**
 * The wizard reads its catalogs (countries, cities, interests) from the API and
 * boots the session from /me. Stub them so the overflow run is hermetic and does
 * not depend on a backend being up.
 */
async function stubApi(page) {
  await page.route(
    (url) => url.pathname.startsWith('/api/'),
    (route) => {
      const path = new URL(route.request().url()).pathname
      if (path === '/api/me') {
        return route.fulfill({ json: JSON.parse(JSON.stringify(USER)) })
      }
      if (path.includes('/countries')) {
        return route.fulfill({ json: [{ id: 1, name: 'Rwanda', code: 'RW' }, { id: 2, name: 'Kenya', code: 'KE' }] })
      }
      if (path.includes('/cities/by-country')) {
        return route.fulfill({ json: [{ id: 1, name: 'Kigali' }, { id: 2, name: 'Huye' }, { id: 3, name: 'Musanze' }] })
      }
      if (path.includes('/languages')) {
        return route.fulfill({
          json: [
            { id: 1, name: 'English' },
            { id: 2, name: 'French' },
            { id: 3, name: 'Swahili' },
            { id: 4, name: 'Kinyarwanda' },
          ],
        })
      }
      if (path.includes('/interests')) {
        return route.fulfill({
          json: ['Music', 'Travel', 'Food', 'Art', 'Sports', 'Technology', 'Reading', 'Cooking', 'Hiking', 'Photography', 'Dance', 'Film']
            .map((name, i) => ({ id: i + 1, name })),
        })
      }
      return route.fulfill({ json: {} })
    },
  )
}

/** Returns every real (non-overlay) scroll container that overflows. */
async function overflowReport(page) {
  return page.evaluate(() => {
    const isInsideOverlay = (el) => {
      let n = el
      while (n && n !== document.body) {
        const cs = getComputedStyle(n)
        if (cs.position === 'fixed' || cs.position === 'absolute') return true
        n = n.parentElement
      }
      return false
    }
    const culprits = []
    for (const el of document.querySelectorAll('*')) {
      const cs = getComputedStyle(el)
      const oy = cs.overflowY
      if ((oy === 'auto' || oy === 'scroll') && el.scrollHeight > el.clientHeight + 2 && !isInsideOverlay(el)) {
        culprits.push({
          tag: el.tagName,
          cls: String(el.className).slice(0, 80),
          sh: el.scrollHeight,
          ch: el.clientHeight,
        })
      }
    }
    const doc = document.scrollingElement
    return { docScroll: doc.scrollHeight, docClient: doc.clientHeight, culprits }
  })
}

async function assertNoScroll(page, label) {
  const r = await overflowReport(page)
  expect(r.docScroll, `${label}: document scrolls (${r.docScroll} > ${r.docClient})`).toBeLessThanOrEqual(r.docClient + 1)
  expect(r.culprits, `${label}: overflowing containers: ${JSON.stringify(r.culprits)}`).toEqual([])
}

async function assertActiveStepFits(page, label) {
  const m = await page.evaluate(() => {
    const body = document.querySelector('.rd-step-body')
    const step = document.querySelector('.rd-step--in')
    const content = document.querySelector('.rd-step--in .rd-step__content')
    const rect = (el) => (el ? { sh: el.scrollHeight, ch: el.clientHeight } : null)
    return { body: rect(body), step: rect(step), content: rect(content) }
  })
  if (m.body) expect(m.body.sh, `${label}: .rd-step-body clipped`).toBeLessThanOrEqual(m.body.ch + EPS)
  if (m.step) expect(m.step.sh, `${label}: active step clipped`).toBeLessThanOrEqual(m.step.ch + EPS)
  if (m.content) expect(m.content.sh, `${label}: step content clipped`).toBeLessThanOrEqual(m.content.ch + EPS)
}

test.describe('setup wizard — no scroll', () => {
  for (const vp of VIEWPORTS) {
    test(`every step fits @ ${vp.name}`, async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height })
      await seedAuth(page)
      await stubApi(page)
      await page.goto('/setup')
      await page.waitForSelector('.rd-step--in form', { timeout: 20_000 })

      let previousTitle = ''
      for (let i = 0; i < STEPS.length; i += 1) {
        const label = `${vp.name}-${STEPS[i]}`
        await page.waitForTimeout(250)
        const title = await page.locator('.rd-step-head h1').first().innerText()
        expect(title, `${label}: expected to be on step ${i + 1}`).not.toBe(previousTitle)

        await assertNoScroll(page, label)
        await assertActiveStepFits(page, label)

        await page.screenshot({ path: `e2e/screenshots/${label}.png` })
        previousTitle = title

        if (i < STEPS.length - 1) {
          await page.locator('.rd-step--in button[type="submit"]').last().click()
          await page.waitForTimeout(800)
        }
      }
    })
  }
})

test.describe('login — no scroll', () => {
  for (const vp of VIEWPORTS) {
    test(`login fits @ ${vp.name}`, async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height })
      await page.goto('/login')
      await page.waitForSelector('form', { timeout: 20_000 })
      await page.waitForTimeout(300)
      await assertNoScroll(page, `${vp.name}-login`)
      await page.screenshot({ path: `e2e/screenshots/${vp.name}-login.png` })
    })
  }
})