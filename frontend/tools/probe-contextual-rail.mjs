import puppeteer from 'puppeteer-core'

const chrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const BASE = 'http://127.0.0.1:5173'
const results = []
const ok = (name, pass, extra = '') => results.push({ name, pass: !!pass, extra })

const browser = await puppeteer.launch({ executablePath: chrome, headless: 'new', args: ['--no-sandbox', '--window-size=1500,1100'], protocolTimeout: 120000 })
const page = await browser.newPage()
const errors = []
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 200)) })
page.on('pageerror', (e) => errors.push('PAGEERROR ' + String(e).slice(0, 200)))

async function login() {
  await page.setViewport({ width: 1440, height: 1000, deviceScaleFactor: 1 })
  await page.goto(BASE + '/login', { waitUntil: 'domcontentloaded', timeout: 60000 })
  await page.waitForSelector('input[name="identifier"]', { timeout: 40000 })
  await page.type('input[name="identifier"]', 'ravi.sharma@example.com', { delay: 5 })
  await page.type('input[name="password"]', 'SeedPass123!', { delay: 5 })
  await Promise.all([
    page.waitForNavigation({ waitUntil: 'domcontentloaded', timeout: 40000 }).catch(() => null),
    page.click('button[type="submit"]'),
  ])
  await page.waitForFunction(() => !!document.querySelector('aside.w-72'), { timeout: 40000 })
}

async function railText(path, expectToken) {
  await page.goto(BASE + path, { waitUntil: 'domcontentloaded', timeout: 60000 })
  await page.waitForFunction(() => !!document.querySelector('aside.w-72'), { timeout: 30000 }).catch(() => {})
  await page
    .waitForFunction(
      (tok) => {
        const rail = document.querySelector('aside.w-72')
        return !!rail && rail.textContent.includes(tok)
      },
      { timeout: 15000 },
      expectToken,
    )
    .catch(() => {})
  await new Promise((r) => setTimeout(r, 1200))
  return page.evaluate(() => {
    const rail = document.querySelector('aside.w-72')
    const doc = document.documentElement
    return {
      text: rail ? rail.textContent : '',
      width: rail ? Math.round(rail.getBoundingClientRect().width) : 0,
      visible: !!rail && getComputedStyle(rail).display !== 'none',
      overflow: doc.scrollWidth > doc.clientWidth + 1,
    }
  })
}

try {
  await login()

  const cases = [
    { path: '/connection', has: ['Your connections', 'Quick actions', 'Add friends'], missing: ['Road events'] },
    { path: '/introduction', has: ['Quick actions', 'Your connections'], missing: [] },
    { path: '/moments', has: ['Quick actions', 'Your connections'], missing: [] },
    { path: '/hubs', has: ['Suggested communities', 'Quick actions'], missing: ['Rewards summary'] },
    { path: '/experiences', has: ['Quick actions'], missing: ['Your connections'] },
    { path: '/rewards', has: ['Rewards summary', 'Redeem points', 'Road events'], missing: ['Your connections'] },
    { path: '/profile', has: ['Quick actions', 'Your connections'], missing: ['Road events'] },
    { path: '/preferences', has: ['Quick actions', 'Complete profile', 'View profile'], missing: ['Suggested communities'] },
  ]

  for (const c of cases) {
    const info = await railText(c.path, c.has[0])
    ok(`[${c.path}] rail visible`, info.visible && info.width >= 260, String(info.width))
    for (const token of c.has) ok(`[${c.path}] has "${token}"`, info.text.includes(token))
    for (const token of c.missing) ok(`[${c.path}] omits "${token}"`, !info.text.includes(token))
    ok(`[${c.path}] no overflow`, !info.overflow)
  }

  ok('No console/page errors', errors.length === 0, [...new Set(errors)].join(' | '))
} catch (e) {
  ok('PROBE runtime error', false, String(e).slice(0, 400))
}

await browser.close()
for (const r of results) console.log(`${r.pass ? 'PASS' : 'FAIL'}  ${r.name}${r.extra ? `  -> ${r.extra}` : ''}`)
const fails = results.filter((r) => !r.pass).length
console.log(`\n${results.length - fails}/${results.length} checks passed`)
process.exit(fails ? 1 : 0)
