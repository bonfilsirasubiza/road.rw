import puppeteer from 'puppeteer-core'
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const b = await puppeteer.launch({ executablePath: CHROME, headless: true, userDataDir: 'C:\\Users\\kevine\\AppData\\Local\\Temp\\opencode\\chrome-probe-lod4', args: ['--no-sandbox','--disable-gpu'] })
const p = await b.newPage()
await p.setViewport({ width: 1440, height: 900 })
await p.evaluateOnNewDocument(() => {
  window.__lodSamples = []
  const rec = () => {
    try {
      window.__lodSamples.push({
        loader: !!document.querySelector('.rnet-loader'),
        grid: document.querySelectorAll('.rnet-loader__card').length,
        pct: document.querySelector('.rnet-loader__pct')?.innerText || null,
      })
    } catch {}
  }
  setInterval(rec, 80)
})
await p.goto('http://localhost:5173/', { waitUntil: 'domcontentloaded', timeout: 60000 }).catch(()=>{})
await new Promise(r => setTimeout(r, 2600))
const out = await p.evaluate(() => {
  const seen = window.__lodSamples || []
  const withLoader = seen.filter(s => s.loader)
  return {
    total: seen.length,
    loaderSeenCount: withLoader.length,
    gridsSeen: [...new Set(withLoader.map(s => s.grid))],
    pctsSeen: [...new Set(withLoader.map(s => s.pct))],
    firstWithLoader: withLoader[0] || null,
    lastWithLoader: withLoader[withLoader.length - 1] || null,
  }
})
console.log(JSON.stringify(out, null, 2))
await b.close()