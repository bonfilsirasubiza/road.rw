import puppeteer from 'puppeteer-core'

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const url = process.argv[2] || 'http://localhost:5173/'

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: true,
  userDataDir: 'C:\\Users\\kevine\\AppData\\Local\\Temp\\opencode\\chrome-probe-foot',
  args: ['--no-sandbox', '--disable-gpu', '--hide-scrollbars'],
  protocolTimeout: 180000,
})
const page = await browser.newPage()
await page.setViewport({ width: 1440, height: 900 })
await page.goto(url, { waitUntil: 'networkidle2', timeout: 60000 }).catch(() => {})
await new Promise((r) => setTimeout(r, 1500))

const result = await page.evaluate(() => {
  const header = document.querySelector('header')
  const footer = document.querySelector('footer')
  const community = footer ? [...footer.querySelectorAll('p, a')].filter((n) => /community|moments/i.test(n.textContent || '')).length : 0
  return {
    navbarH: header ? Math.round(header.getBoundingClientRect().height) : null,
    headerPosition: header ? getComputedStyle(header).position : null,
    communityMentions: community,
    rdNum: document.querySelectorAll('.rd-num').length,
    floatCards: document.querySelectorAll('.rnet-float').length,
    heroCards: document.querySelectorAll('main .rnet-tilt').length,
    statsRowGone: !document.querySelector('main .rd-num') && ![...document.querySelectorAll('main p')].some(p => /^(Members|Countries|Cities)$/.test(((p.previousElementSibling||{}).textContent||'').trim())),
  }
})

console.log(JSON.stringify(result, null, 2))
await browser.close()