/** Phase 1 BEFORE evidence: real clicks on each landing CTA, anonymous visitor. */
import puppeteer from 'puppeteer-core'
const browser = await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']})
const page = await browser.newPage(); await page.setViewport({width:1440,height:900})
const sleep = ms => new Promise(r=>setTimeout(r,ms))
const CTAS = [
  ['/', 'Join to attend'],
  ['/', 'Share your own moment'],
  ['/', 'Visit this hub'],
  ['/how-it-works', 'Start Free'],
  ['/features', 'Explore Features by Joining'],
  ['/community', 'Join the circle'],
  ['/community', 'Find your circle'],
]
for (const [view, text] of CTAS) {
  await page.goto('http://localhost:5173'+view, {waitUntil:'networkidle2', timeout:60000})
  await page.evaluate(()=>sessionStorage.clear()); await sleep(700)
  const clicked = await page.evaluate(t => {
    const el = [...document.querySelectorAll('button,a')].find(n=>n.textContent.trim().replace(/\s+/g,' ')===t)
    if (el) { el.click(); return true } return false
  }, text)
  await sleep(900)
  const url = page.url().replace('http://localhost:5173','')||'/'
  const intent = await page.evaluate(()=>sessionStorage.getItem('roadnet_intended_destination'))
  const dialog = await page.evaluate(()=>!!document.querySelector('[role="dialog"]'))
  const verdict = intent ? 'intent OK' : 'INTENT LOST'
  console.log(`"${text}" @ ${view}`)
  console.log(`   clicked=${clicked} -> ${url} | prompt=${dialog?'yes':'no '} | ${verdict}${intent?' ('+intent+')':''}`)
}
await browser.close()
