import puppeteer from 'puppeteer-core'
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const b = await puppeteer.launch({ executablePath: CHROME, headless: true, userDataDir: 'C:\\Users\\kevine\\AppData\\Local\\Temp\\opencode\\chrome-probe-lod3', args: ['--no-sandbox','--disable-gpu'] })
const p = await b.newPage()
await p.setViewport({ width: 1440, height: 900 })
await p.goto('http://localhost:5173/', { waitUntil: 'networkidle0', timeout: 60000 }).catch(()=>{})
await p.waitForFunction(() => document.querySelector('.rnet-landing') !== null, { timeout: 30000 })
const out = await p.evaluate(() => ({
  reduced: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  flag: (() => { try { return sessionStorage.getItem('rnet_intro_seen') } catch { return 'ERR' } })(),
  loader: !!document.querySelector('.rnet-loader'),
  cls: document.documentElement.className,
}))
console.log(JSON.stringify(out, null, 2))
await b.close()
