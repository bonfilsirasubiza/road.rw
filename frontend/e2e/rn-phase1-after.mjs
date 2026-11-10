/** Phase 1 AFTER evidence: every conversion CTA prompts AND remembers its target. */
import puppeteer from 'puppeteer-core'
const browser = await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']})
const page = await browser.newPage(); await page.setViewport({width:1440,height:900})
page.on('pageerror', e => console.log('   [pageerror]', String(e).slice(0,160)))
const CTAS = [
  ['/', 'Join to attend', '/rewards/events'],
  ['/', 'Share your own moment', '/moments'],
  ['/', 'Visit this hub', /^\/hubs\?city=[^&]+$/],
  ['/', 'Browse every city hub', '/hubs'],
  ['/how-it-works', 'Start Free', '/discover'],
  ['/features', 'Explore Features by Joining', '/discover'],
  ['/community', 'Join the circle', '/discover'],
  ['/community', 'Find your circle', '/discover'],
]
let pass = 0
for (const [view, text, expect] of CTAS) {
  await page.goto('http://localhost:5173'+view, {waitUntil:'networkidle2', timeout:60000})
  await page.evaluate(()=>sessionStorage.clear()); await new Promise(r=>setTimeout(r,700))
  await page.evaluate(t=>{const el=[...document.querySelectorAll('button,a')].find(n=>n.textContent.trim().replace(/\s+/g,' ')===t); if(el) el.click()}, text)
  await new Promise(r=>setTimeout(r,1200))
  const dialog = await page.evaluate(()=>!!document.querySelector('[role="dialog"]'))
  const shown = await page.evaluate(()=>{const d=document.querySelector('[role="dialog"]'); return d?d.innerText.replace(/\s+/g,' ').slice(0,60):''})
  // Choose "I already have an account" -> the login leg
  await page.evaluate(()=>{const b=[...document.querySelectorAll('[role="dialog"] button')].find(x=>/already have an account/i.test(x.textContent)); if(b) b.click()})
  await new Promise(r=>setTimeout(r,1000))
  const url = page.url().replace('http://localhost:5173','')
  const intent = await page.evaluate(()=>sessionStorage.getItem('roadnet_intended_destination'))
  // "Visit this hub" opens that specific city, so its remembered destination
  // carries a ?city= query; every other CTA targets a bare path.
  const matched = expect instanceof RegExp ? expect.test(intent ?? '') : intent === expect
  const ok = dialog && matched && url.startsWith('/login')
  if (ok) pass++
  console.log(`${ok?'PASS':'FAIL'} "${text}" @ ${view}`)
  console.log(`   prompt=${dialog?'yes':'NO '} -> ${url} | intent=${intent} (expected ${expect})`)
  if (dialog) console.log(`   prompt text: ${JSON.stringify(shown)}`)
}
console.log(`\n${pass}/${CTAS.length} CTAs prompt + remember their destination`)
// The two experience booking CTAs
await page.goto('http://localhost:5173/experiences', {waitUntil:'networkidle2'})
await new Promise(r=>setTimeout(r,900))
for (const label of ['Book a live experience','Browse open experiences']) {
  await page.goto('http://localhost:5173/',{waitUntil:'networkidle2'})
  await page.evaluate(()=>sessionStorage.clear()); await new Promise(r=>setTimeout(r,700))
  await page.evaluate(t=>{const el=[...document.querySelectorAll('button')].find(n=>n.textContent.trim().replace(/\s+/g,' ')===t); if(el) el.click()}, label)
  await new Promise(r=>setTimeout(r,1200))
  const dialog = await page.evaluate(()=>!!document.querySelector('[role="dialog"]'))
  await page.evaluate(()=>{const b=[...document.querySelectorAll('[role="dialog"] button')].find(x=>/already have an account/i.test(x.textContent)); if(b) b.click()})
  await new Promise(r=>setTimeout(r,900))
  const intent = await page.evaluate(()=>sessionStorage.getItem('roadnet_intended_destination'))
  const ok = dialog && intent === '/experiences/browse'
  if (ok) pass++
  console.log(`${ok?'PASS':'FAIL'} "${label}": prompt=${dialog?'yes':'NO'} intent=${intent}`)
}
console.log(`\nTOTAL: ${pass}/${CTAS.length+2}`)
await browser.close()
