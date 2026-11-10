// ROAD.rw responsive audit — headless Chrome at 8 widths.
// Flags: hscroll | culprit (past right edge, unclipped) | touch (<24px targets, WCAG 2.5.8 AA)
// Usage: node tools/audit.mjs [--json] [--width=360] [--only=landing,login]
import puppeteer from 'puppeteer-core'
import fs from 'node:fs'

const BASE = process.env.AUDIT_BASE || 'http://localhost:5173'
const CHROME = process.env.CHROME_PATH || '/usr/bin/google-chrome'
const WIDTHS = [320, 360, 390, 430, 600, 768, 1024, 1280, 1440, 1920]
const HEIGHTS = { 320: 568, 360: 740, 390: 844, 430: 932, 600: 960, 768: 1024, 1024: 768, 1280: 800, 1440: 900, 1920: 1080 }

// lane: public | user | provider | org | admin
const ROUTES = [
  ['Landing', '/', 'public'],
  ['Login', '/login', 'public'],
  ['Register', '/register', 'public'],
  ['Signup', '/signup', 'public'],
  ['ForgotPassword', '/forgot-password', 'public'],
  ['ResetPassword', '/reset-password', 'public'],
  ['VerifyEmail', '/verify-email', 'public'],
  ['ExperiencesBrowse', '/experiences/browse', 'public'],
  ['Discover', '/discover', 'user'],
  ['Moments', '/moments', 'user'],
  ['Profile', '/profile', 'user'],
  ['Introduction', '/introduction', 'user'],
  ['Connection', '/connection', 'user'],
  ['Marketplace', '/marketplace', 'user'],
  ['Experiences', '/experiences', 'user'],
  ['Hubs', '/hubs', 'user'],
  ['Rewards', '/rewards', 'user'],
  ['RoadCards', '/rewards/cards', 'user'],
  ['RoadEvents', '/rewards/events', 'user'],
  ['Subscription', '/subscription', 'user'],
  ['Notifications', '/notifications', 'user'],
  ['Settings', '/settings', 'user'],
  ['Safety', '/safety', 'user'],
  ['Preferences', '/preferences', 'user'],
  ['Passport', '/passport', 'user'],
  ['ProviderDashboard', '/provider/dashboard', 'provider'],
  ['ProviderOnboarding', '/provider/onboarding', 'provider'],
  ['ProviderListings', '/provider/listings', 'provider'],
  ['ProviderBookings', '/provider/bookings', 'provider'],
  ['ProviderReviews', '/provider/reviews', 'provider'],
  ['ProviderEarnings', '/provider/earnings', 'provider'],
  ['ProviderSafety', '/provider/safety', 'provider'],
  ['OrgDashboard', '/organization/dashboard', 'org'],
  ['OrgProfile', '/organization/profile', 'org'],
  ['OrgManagedProfiles', '/organization/managed-profiles', 'org'],
  ['OrgListings', '/organization/listings', 'org'],
  ['OrgCalendar', '/organization/calendar', 'org'],
  ['OrgBookings', '/organization/bookings', 'org'],
  ['OrgReviews', '/organization/reviews', 'org'],
  ['OrgEarnings', '/organization/earnings', 'org'],
  ['OrgStaff', '/organization/staff', 'org'],
  ['OrgSafety', '/organization/safety', 'org'],
  ['AdminDashboard', '/admin/dashboard', 'admin'],
  ['AdminUsers', '/admin/users', 'admin'],
  ['AdminUserDetail', '/admin/users/5', 'admin'],
  ['AdminMedia', '/admin/profiles/media', 'admin'],
  ['AdminVerifications', '/admin/profiles/verifications', 'admin'],
  ['AdminMatches', '/admin/connections', 'admin'],
  ['AdminAbuseQueue', '/admin/connections/abuse-queue', 'admin'],
  ['AdminMatchWeights', '/admin/match-weights', 'admin'],
  ['AdminSpotCheck', '/admin/spot-check', 'admin'],
  ['AdminDiscovery', '/admin/discovery', 'admin'],
  ['AdminMoments', '/admin/moments', 'admin'],
  ['AdminProviders', '/admin/listings/providers', 'admin'],
  ['AdminPartners', '/admin/partners', 'admin'],
  ['AdminCategories', '/admin/listings/categories', 'admin'],
  ['AdminBookings', '/admin/bookings', 'admin'],
  ['AdminPayments', '/admin/payments', 'admin'],
  ['AdminReviews', '/admin/reviews', 'admin'],
  ['AdminReports', '/admin/reports', 'admin'],
  ['AdminSafety', '/admin/safety', 'admin'],
  ['AdminCompliance', '/admin/compliance', 'admin'],
  ['AdminOrganizations', '/admin/organizations', 'admin'],
  ['AdminPrivacy', '/admin/privacy', 'admin'],
  ['AdminSubscriptions', '/admin/subscriptions', 'admin'],
  ['AdminNotifications', '/admin/notifications', 'admin'],
  ['AdminContent', '/admin/content', 'admin'],
  ['AdminAnalytics', '/admin/analytics', 'admin'],
  ['AdminRewards', '/admin/rewards', 'admin'],
  ['AdminAdminUsers', '/admin/admin-users', 'admin'],
  ['AdminSettings', '/admin/settings', 'admin'],
]

const CREDS = {
  user: { identifier: 'ravi.sharma@example.com', password: 'SeedPass123!' },
  provider: { identifier: 'amara.diallo@example.com', password: 'Password123!' },
  org: { identifier: 'idrissa.kone@example.com', password: 'Password123!' },
  admin: { identifier: 'admin@gmail.com', password: 'Admin@12345' },
}

const AUDIT_FN = `() => {
  const vw = window.innerWidth
  const issues = []
  const over = document.documentElement.scrollWidth - vw
  if (over > 2) issues.push({ type: 'hscroll', detail: 'overflows by ' + over + 'px' })
  const culprits = []
  for (const el of document.querySelectorAll('body *')) {
    const cs = getComputedStyle(el)
    if (cs.display === 'none' || cs.visibility === 'hidden') continue
    const r = el.getBoundingClientRect()
    if (r.width === 0 || r.height === 0) continue
    if (r.right > vw + 2 && r.width <= vw * 3) {
      let p = el.parentElement
      let clipped = false
      while (p && p !== document.body) {
        const pcs = getComputedStyle(p)
        if (/(auto|scroll|hidden|clip)/.test(pcs.overflowX)) { clipped = true; break }
        p = p.parentElement
      }
      if (!clipped) {
        culprits.push(el.tagName.toLowerCase() + '[' + String(el.className || '').slice(0, 60) + '] right=' + Math.round(r.right))
      }
    }
  }
  const uniq = [...new Set(culprits)].slice(0, 3)
  if (uniq.length) issues.push({ type: 'culprit', detail: uniq.join(' | ') })
  if (vw < 700) {
    const small = []
    for (const el of document.querySelectorAll('button, a, input, select, textarea, [role="button"]')) {
      const cs = getComputedStyle(el)
      if (cs.display === 'none' || cs.visibility === 'hidden' || cs.pointerEvents === 'none') continue
      const r = el.getBoundingClientRect()
      if (r.width === 0 || r.height === 0) continue
      if (Math.min(r.width, r.height) < 24) {
        small.push(el.tagName.toLowerCase() + ' ' + Math.round(r.width) + 'x' + Math.round(r.height))
        if (small.length >= 5) break
      }
    }
    if (small.length) issues.push({ type: 'touch', detail: [...new Set(small)].join(' | ') })
  }
  return { vw, issues }
}`

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function main() {
  const wantJson = process.argv.includes('--json')
  const wArg = (process.argv.find((a) => a.startsWith('--width=')) || '').slice(8)
  const onlyArg = (process.argv.find((a) => a.startsWith('--only=')) || '').slice(7)
  const widths = wArg ? [Number(wArg)] : WIDTHS
  let routes = ROUTES
  if (onlyArg) {
    const keys = onlyArg.toLowerCase().split(',')
    routes = ROUTES.filter(([name]) => keys.some((k) => name.toLowerCase().includes(k)))
  }

  const browser = await puppeteer.launch({
    executablePath: CHROME,
    headless: true,
    args: ['--no-sandbox', '--disable-gpu', '--hide-scrollbars', '--mute-audio', '--force-device-scale-factor=1'],
  })

  // Login once per role via the app origin
  const tokens = {}
  {
    const page = await browser.newPage()
    await page.goto(BASE + '/login', { waitUntil: 'load', timeout: 30000 })
    for (const lane of Object.keys(CREDS)) {
      try {
        tokens[lane] = await page.evaluate(async (creds) => {
          const res = await fetch('/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(creds),
          })
          const d = await res.json()
          return d.token || ''
        }, CREDS[lane])
      } catch {
        tokens[lane] = ''
      }
      console.error('token ' + lane + ': ' + (tokens[lane] ? 'ok' : 'MISSING'))
    }
    await page.close()
  }

  const results = []
  for (const width of widths) {
    for (const [name, route, lane] of routes) {
      const page = await browser.newPage()
      try {
        await page.setViewport({ width, height: HEIGHTS[width] || 900, deviceScaleFactor: 1 })
        const token = lane === 'public' ? null : tokens[lane]
        if (token) {
          await page.evaluateOnNewDocument((t) => {
            try { localStorage.setItem('roadnet_token', t) } catch (e) {}
          }, token)
        }
        await page.goto(BASE + route, { waitUntil: 'load', timeout: 30000 })
        await sleep(1500)
        const audit = await page.evaluate('(' + AUDIT_FN + ')()')
        results.push({ name, route, lane, width, ...audit })
        console.error('[' + width + '] ' + name + ': ' + (audit.issues.map((i) => i.type).join(',') || 'ok'))
      } catch (e) {
        results.push({ name, route, lane, width, error: e.message })
        console.error('[' + width + '] ' + name + ': ERROR ' + e.message)
      } finally {
        try { await page.close() } catch (e) { /* tab already gone */ }
      }
    }
  }

  await browser.close()
  fs.mkdirSync('tools', { recursive: true })
  fs.writeFileSync('tools/audit-results.json', JSON.stringify(results, null, 2))

  const flagged = results.filter((r) => r.error || (r.issues && r.issues.length))
  if (wantJson) {
    console.log(JSON.stringify(results, null, 2))
  } else {
    console.log('')
    console.log(results.length + ' audits, ' + flagged.length + ' flagged. JSON: tools/audit-results.json')
    const byName = new Map()
    for (const r of flagged) {
      if (!byName.has(r.name)) byName.set(r.name, [])
      byName.get(r.name).push(r)
    }
    for (const [name, rows] of [...byName.entries()].sort()) {
      console.log('')
      console.log(name)
      for (const r of rows.sort((a, b) => a.width - b.width)) {
        if (r.error) { console.log('  [' + r.width + '] ERROR: ' + r.error); continue }
        console.log('  [' + r.width + '] ' + r.issues.map((i) => i.type).join(', '))
        for (const i of r.issues) console.log('      - ' + i.detail)
      }
    }
  }
  process.exit(0)
}

main().catch((e) => { console.error(e); process.exit(1) })
