/** Diagnose which ancestor breaks position:fixed for the navbar. */
import puppeteer from 'puppeteer-core'

const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome', headless: 'new',
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu'],
})
const page = await browser.newPage()
await page.setViewport({ width: 1440, height: 900 })

for (const path of ['/', '/experiences/browse']) {
  await page.goto(`http://127.0.0.1:4173${path}`, { waitUntil: 'networkidle2', timeout: 45000 })
  await new Promise((r) => setTimeout(r, 1500))
  const info = await page.evaluate(() => {
    const header = document.querySelector('header')
    if (!header) return { path: location.pathname, error: 'no header' }
    const offenders = []
    let el = header.parentElement
    while (el && el !== document.documentElement) {
      const cs = getComputedStyle(el)
      const flags = []
      if (cs.transform !== 'none') flags.push(`transform=${cs.transform}`)
      if (cs.perspective !== 'none') flags.push(`perspective=${cs.perspective}`)
      if (cs.filter !== 'none') flags.push(`filter=${cs.filter}`)
      if (cs.backdropFilter && cs.backdropFilter !== 'none') flags.push(`backdrop-filter=${cs.backdropFilter}`)
      if (cs.willChange && cs.willChange !== 'auto') flags.push(`will-change=${cs.willChange}`)
      if (cs.contain && cs.contain !== 'none') flags.push(`contain=${cs.contain}`)
      if (cs.containerType && cs.contain !== 'inline-size') flags.push(`container-type=${cs.containerType}`)
      if (cs.translate && cs.translate !== 'none') flags.push(`translate=${cs.translate}`)
      if (cs.rotate && cs.rotate !== 'none') flags.push(`rotate=${cs.rotate}`)
      if (flags.length) {
        offenders.push({ tag: el.tagName, cls: (el.className || '').toString().slice(0, 80), flags })
      }
      el = el.parentElement
    }
    return { path: location.pathname, offenders }
  })
  console.log('\n=== ' + info.path + ' ===')
  if (info.error) { console.log(info.error); continue }
  if (!info.offenders.length) console.log('no transform/filter ancestors — header is clean')
  for (const o of info.offenders) console.log(`${o.tag}.${o.cls}\n   -> ${o.flags.join(', ')}`)
}

await browser.close()
