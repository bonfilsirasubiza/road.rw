import { test, expect } from '@playwright/test'
import fs from 'node:fs'
import { PORTAL_ROUTE_SAMPLES } from '../src/config/portalRoutes.js'

/**
 * Section 0 — WHITE BACKGROUND EVERYWHERE (proof).
 *
 * Loads every individual-portal route at the three desktop viewports the spec
 * names (1280x720, 1366x768, 1440x900) and, from computed styles, asserts:
 *   - html / body / #root / PortalShell / <main> are rgb(255,255,255) with no
 *     background-image;
 *   - no large (>=300x120) element paints a gradient background outside a card
 *     photo area;
 *   - no large element paints a red page background.
 * Offenders are printed so the fix list is data, not guesswork.
 */

const MEMBER = {
  id: 'e2e-member',
  username: 'e2e',
  displayName: 'E2E Member',
  email: 'e2e@example.com',
  role: 'USER',
  accountType: 'MEMBER',
  profileCompleted: true,
  subscriptionTier: 'FREE',
}

const VIEWPORTS = [
  { width: 1280, height: 720 },
  { width: 1366, height: 768 },
  { width: 1440, height: 900 },
]

async function authAs(page) {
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
      const path = new URL(route.request().url()).pathname
      if (path === '/api/me') return route.fulfill({ json: MEMBER })
      if (path === '/api/discover') return route.fulfill({ json: { candidates: [], totalElements: 0 } })
      if (path === '/api/discover/profile-score') return route.fulfill({ json: { maximumAchievable: 80 } })
      if (path === '/api/cities/hubs') return route.fulfill({ json: [] })
      if (path === '/api/languages') return route.fulfill({ json: [] })
      if (path === '/api/me/profile') return route.fulfill({ json: { preference: {}, connectionStats: {}, moments: [], badges: [] } })
      if (path === '/api/wallet/balance') return route.fulfill({ json: { balance: 0, minWithdraw: 0, methods: [] } })
      if (path === '/api/listings') return route.fulfill({ json: [] })
      if (path === '/api/moments') return route.fulfill({ json: { moments: [] } })
      if (path === '/api/friends/overview') return route.fulfill({ json: { friends: [] } })
      if (path === '/api/rewards') return route.fulfill({ json: { pointsBalance: 0, walletBalance: 0, balance: 0, currency: 'RWF', roadStatus: { level: 1, nextThreshold: 100 } } })
      // Rewards sub-pages
      if (path === '/api/rewards/wallet') return route.fulfill({ json: { balance: 0, walletBalance: 0, currency: 'RWF' } })
      if (path === '/api/rewards/cards' || path === '/api/rewards/cards/categories' || path === '/api/rewards/cards/sent' || path === '/api/rewards/cards/received') return route.fulfill({ json: [] })
      if (path === '/api/rewards/events' || path === '/api/rewards/events/mine') return route.fulfill({ json: [] })
      if (path === '/api/rewards/card-recipients') return route.fulfill({ json: [] })
      // Marketplace
      if (path === '/api/marketplace' || path === '/api/marketplace/categories' || path === '/api/marketplace/mine') return route.fulfill({ json: [] })
      // Subscription
      if (path === '/api/subscription/plans' || path === '/api/subscription/services') return route.fulfill({ json: [] })
      if (path === '/api/subscription/access' || path === '/api/me/access') return route.fulfill({ json: { boosts: { allowancePerWeek: 0 }, walletBalance: 0, roadStatus: '' } })
      if (path === '/api/subscription') return route.fulfill({ json: {} })
      // Passport
      if (path === '/api/countries') return route.fulfill({ json: [] })
      if (path === '/api/passport') return route.fulfill({ json: {} })
      // Road Manager
      if (path.startsWith('/api/road-manager/')) {
        if (path.endsWith('/overview') || path.endsWith('/eligibility')) return route.fulfill({ json: {} })
        return route.fulfill({ json: [] })
      }
      if (path === '/api/notifications/unread-count') return route.fulfill({ json: { count: 0 } })
      if (path === '/api/connection/unread-count') return route.fulfill({ json: { count: 0 } })
      if (path.includes('/trust')) return route.fulfill({ json: { score: 0, level: '' } })
      return route.fulfill({ json: {} })
    },
  )
}

async function measure(page) {
  return page.evaluate(() => {
    const bgOf = (el) => {
      if (!el) return null
      const cs = getComputedStyle(el)
      return { color: cs.backgroundColor, image: cs.backgroundImage }
    }
    const rectOk = (el) => {
      const r = el.getBoundingClientRect()
      return r.width >= 300 && r.height >= 120
    }
    const describe = (el) => {
      const cls = typeof el.className === 'string' ? el.className : ''
      return { tag: el.tagName.toLowerCase(), cls: cls.slice(0, 120) }
    }

    const gradients = []
    const reds = []
    const bigNonWhite = []
    const vpArea = window.innerWidth * window.innerHeight

    for (const el of document.querySelectorAll('body *')) {
      const tag = el.tagName.toLowerCase()
      if (tag === 'img' || tag === 'svg' || tag === 'canvas' || tag === 'video') continue
      if (!rectOk(el)) continue
      const cs = getComputedStyle(el)
      const cls = typeof el.className === 'string' ? el.className : ''
      const isImageArea = el.closest('[data-card-media], [data-allow-bg="image"]') !== null
      // A dark/white scrim stacked on media is an allowed image overlay (0.4).
      const isScrim = /(from|to|via)-(?:black|white)(?:\/|$|\s)/.test(cls)
      if (!isImageArea && !isScrim && /gradient\(/i.test(cs.backgroundImage)) {
        gradients.push({ ...describe(el), image: cs.backgroundImage.slice(0, 90) })
      }
      const m = cs.backgroundColor.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?/)
      if (m) {
        const [r, g, b] = [m[1], m[2], m[3]].map(Number)
        const a = m[4] === undefined ? 1 : Number(m[4])
        const cl = typeof el.className === 'string' ? el.className : ''
        const isControl = tag === 'button' || tag === 'a' || /(badge|chip|pill|tag|btn|button|dot)/i.test(cl)
        if (a > 0.4 && r > 180 && g < 90 && b < 90 && !isControl) {
          reds.push({ ...describe(el), bg: cs.backgroundColor })
        }
        const r2 = el.getBoundingClientRect()
        const isWhite = r >= 248 && g >= 248 && b >= 248
        if (a > 0.4 && !isWhite && !isControl && (r2.width * r2.height) / vpArea > 0.25) {
          bigNonWhite.push({ ...describe(el), bg: cs.backgroundColor })
        }
      }
    }

    return {
      html: bgOf(document.documentElement),
      body: bgOf(document.body),
      root: bgOf(document.getElementById('root')),
      shell: bgOf(document.querySelector('[data-testid="portal-shell"]')),
      main: bgOf(document.querySelector('[data-testid="portal-main"]')),
      gradients,
      reds,
      bigNonWhite,
    }
  })
}

test.describe('Section 0 — portal is white everywhere', () => {  for (const vp of VIEWPORTS) {
    test(`white canvas on every portal route @${vp.width}x${vp.height}`, async ({ page }) => {
      test.setTimeout(600000)
      page.setDefaultTimeout(45000)
      await page.setViewportSize(vp)
      await authAs(page)

      // Warm up the Vite dev server: the very first navigation of the run can
      // trigger cold dependency optimization and blow past a single goto
      // timeout, which shows up as a flaky TimeoutError (not a real offender).
      await page.goto(PORTAL_ROUTE_SAMPLES[0], { waitUntil: 'domcontentloaded', timeout: 120000 })
      await page.waitForSelector('[data-testid="portal-shell"]', { timeout: 60000 }).catch(() => {})

      const failures = []
      const allGradients = []
      const allReds = []
      const allBig = []
      const shellCounts = { white: 0, total: 0, missing: [] }

      for (const route of PORTAL_ROUTE_SAMPLES) {
        await page.goto(route, { waitUntil: 'domcontentloaded', timeout: 45000 })
        await page.waitForSelector('[data-testid="portal-shell"]', { timeout: 30000 }).catch(() => {})
        await page.evaluate(() => (document.fonts ? document.fonts.ready : Promise.resolve()))
        await page.waitForTimeout(500)

        const m = await measure(page)

        if (vp.width === 1280 || vp.width === 1440) {
          const dir = `e2e/screenshots/portal-white/${vp.width}x${vp.height}`
          fs.mkdirSync(dir, { recursive: true })
          const slug = route.replace(/^\//, '').replace(/[^\w-]+/g, '_') || 'home'
          await page.screenshot({ path: `${dir}/${slug}.png` })
        }

        const expectWhite = (name, v) => {
          const ok = v && /rgb\(255,\s*255,\s*255\)/.test(v.color) && (v.image === 'none' || v.image === '')
          if (!ok) failures.push(`${route} ${vp.width}: ${name} = ${JSON.stringify(v)}`)
        }
        expectWhite('html', m.html)
        expectWhite('body', m.body)
        expectWhite('root', m.root)
        if (m.shell) { shellCounts.total += 1; expectWhite('shell', m.shell) }
        else shellCounts.missing.push(route)
        if (m.main) expectWhite('main', m.main)

        for (const g of m.gradients) allGradients.push({ route, ...g })
        for (const r of m.reds) allReds.push({ route, ...r })
        for (const b of m.bigNonWhite) allBig.push({ route, ...b })
      }

      if (allGradients.length || allReds.length || allBig.length || failures.length || shellCounts.missing.length) {
        console.log('\n===== Section 0 offenders @' + vp.width + 'x' + vp.height + ' =====')
        if (failures.length) console.log('NON-WHITE ROOTS:\n' + failures.join('\n'))
        if (shellCounts.missing.length) console.log('SHELL NOT FOUND:\n' + shellCounts.missing.join('\n'))
        if (allGradients.length) console.log('LARGE GRADIENTS:\n' + allGradients.map((g) => `  ${g.route} <${g.tag} class="${g.cls}"> ${g.image}`).join('\n'))
        if (allReds.length) console.log('LARGE RED:\n' + allReds.map((r) => `  ${r.route} <${r.tag} class="${r.cls}"> ${r.bg}`).join('\n'))
        if (allBig.length) console.log('LARGE NON-WHITE:\n' + allBig.map((b) => `  ${b.route} <${b.tag} class="${b.cls}"> ${b.bg}`).join('\n'))
      }

      expect.soft(failures, 'portal roots must be white').toEqual([])
      expect.soft(shellCounts.missing, 'every portal route renders the shell').toEqual([])
      expect.soft(allReds, 'no large red page backgrounds').toEqual([])
      expect.soft(allGradients, 'no large gradient backgrounds outside image areas').toEqual([])
    })
  }
})
