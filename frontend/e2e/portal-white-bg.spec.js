import { test, expect } from '@playwright/test'
import fs from 'node:fs'
import { PORTAL_ROUTE_SAMPLES } from '../src/config/portalRoutes.js'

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

const RAIL_SELECTOR = '[data-testid="portal-right-rail"],.px-right-rail,.rd-right-rail,[data-portal-rail]'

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
      if (path === '/api/rewards/wallet') return route.fulfill({ json: { balance: 0, walletBalance: 0, currency: 'RWF' } })
      if (path.startsWith('/api/rewards/cards') || path.startsWith('/api/rewards/events')) return route.fulfill({ json: [] })
      if (path === '/api/rewards/card-recipients') return route.fulfill({ json: [] })
      if (path.startsWith('/api/marketplace')) return route.fulfill({ json: [] })
      if (path.startsWith('/api/subscription')) return route.fulfill({ json: [] })
      if (path === '/api/me/access') return route.fulfill({ json: { boosts: { allowancePerWeek: 0 }, walletBalance: 0, roadStatus: '' } })
      if (path === '/api/countries') return route.fulfill({ json: [] })
      if (path === '/api/passport') return route.fulfill({ json: {} })
      if (path.startsWith('/api/road-manager/')) {
        if (path.endsWith('/overview') || path.endsWith('/eligibility')) return route.fulfill({ json: {} })
        return route.fulfill({ json: [] })
      }
      if (path === '/api/notifications/unread-count' || path === '/api/connection/unread-count') return route.fulfill({ json: { count: 0 } })
      if (path.includes('/trust')) return route.fulfill({ json: { score: 0, level: '' } })
      return route.fulfill({ json: {} })
    },
  )
}

function parseColor(value) {
  const match = String(value || '').match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/)
  if (!match) return null
  return {
    r: Number(match[1]),
    g: Number(match[2]),
    b: Number(match[3]),
    a: match[4] === undefined ? 1 : Number(match[4]),
  }
}

function isNearWhite(value) {
  const c = parseColor(value)
  return !!c && (c.a === 0 || (c.r >= 245 && c.g >= 245 && c.b >= 245))
}

async function measure(page) {
  return page.evaluate((railSelector) => {
    const shell = document.querySelector('[data-testid="portal-shell"]')
    const main = document.querySelector('[data-testid="portal-main"]')
    const stage = document.querySelector('.px-stage')
    const content = document.querySelector('.px-stage-content')
    const bg = (el) => (el ? getComputedStyle(el).backgroundColor : null)
    const describe = (el) => {
      const cls = typeof el.className === 'string' ? el.className : ''
      return { tag: el.tagName.toLowerCase(), cls: cls.slice(0, 120) }
    }

    const reds = []
    for (const el of document.querySelectorAll('body *')) {
      const rect = el.getBoundingClientRect()
      if (rect.width < 300 || rect.height < 120) continue
      const cs = getComputedStyle(el)
      const c = cs.backgroundColor.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/)
      if (!c) continue
      const [r, g, b] = [c[1], c[2], c[3]].map(Number)
      const a = c[4] === undefined ? 1 : Number(c[4])
      const cls = typeof el.className === 'string' ? el.className : ''
      const isControl = ['button', 'a'].includes(el.tagName.toLowerCase()) || /(badge|chip|pill|tag|btn|button|dot)/i.test(cls)
      if (a > 0.4 && r > 180 && g < 90 && b < 90 && !isControl) {
        reds.push({ ...describe(el), bg: cs.backgroundColor })
      }
    }

    const mainWidth = main?.clientWidth || 0
    const contentWidth = content?.getBoundingClientRect().width || 0

    return {
      shell: !!shell,
      page: shell?.getAttribute('data-page') || null,
      main: !!main,
      stage: !!stage,
      content: !!content,
      railCount: document.querySelectorAll(railSelector).length,
      stageRatio: mainWidth ? +(contentWidth / mainWidth).toFixed(3) : 0,
      bg: {
        html: bg(document.documentElement),
        body: bg(document.body),
        root: bg(document.getElementById('root')),
        shell: bg(shell),
      },
      reds,
    }
  }, RAIL_SELECTOR)
}

test.describe('Portal cinematic full-width sweep', () => {
  for (const vp of VIEWPORTS) {
    test(`every portal route is full width and rail-free @${vp.width}x${vp.height}`, async ({ page }) => {
      test.setTimeout(600000)
      page.setDefaultTimeout(45000)
      await page.setViewportSize(vp)
      await authAs(page)

      await page.goto(PORTAL_ROUTE_SAMPLES[0], { waitUntil: 'domcontentloaded', timeout: 120000 })
      await page.waitForSelector('[data-testid="portal-shell"]', { timeout: 60000 }).catch(() => {})
      await page.evaluate(() => (document.fonts ? document.fonts.ready : Promise.resolve()))

      const missingShell = []
      const missingStage = []
      const rails = []
      const narrow = []
      const nonWhite = []
      const reds = []
      let measured = 0

      for (const route of PORTAL_ROUTE_SAMPLES) {
        await page.goto(route, { waitUntil: 'domcontentloaded', timeout: 45000 })
        await page.waitForSelector('[data-testid="portal-shell"]', { timeout: 30000 })
        await page.evaluate(() => (document.fonts ? document.fonts.ready : Promise.resolve()))
        await page.waitForTimeout(250)

        const m = await measure(page)
        measured += 1

        if (!m.shell || !m.main) missingShell.push(route)
        if (!m.stage || !m.content) missingStage.push(route)
        if (m.railCount) rails.push({ route, count: m.railCount })
        if (m.stageRatio < 0.9) narrow.push({ route, ratio: m.stageRatio })
        for (const [name, value] of Object.entries(m.bg)) {
          if (!isNearWhite(value)) nonWhite.push({ route, name, value })
        }
        for (const red of m.reds) reds.push({ route, ...red })

        if (vp.width === 1280) {
          const dir = 'e2e/screenshots/portal-cinematic/1280x720'
          fs.mkdirSync(dir, { recursive: true })
          const slug = route.replace(/^\//, '').replace(/[^\w-]+/g, '_') || 'home'
          await page.screenshot({ path: `${dir}/${slug}.png`, animations: 'disabled' })
        }
      }

      expect.soft(measured, 'all portal sample routes were measured').toBe(PORTAL_ROUTE_SAMPLES.length)
      expect.soft(missingShell, 'every portal route renders the shell and main').toEqual([])
      expect.soft(missingStage, 'every portal route renders the cinematic stage').toEqual([])
      expect.soft(rails, 'no portal route renders a right rail').toEqual([])
      expect.soft(narrow, 'stage content uses the full main width').toEqual([])
      expect.soft(nonWhite, 'portal base surfaces stay white-dominant').toEqual([])
      expect.soft(reds, 'no large red page backgrounds').toEqual([])
    })
  }
})
