import puppeteer from 'puppeteer-core'
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const b = await puppeteer.launch({ executablePath: CHROME, headless: true, userDataDir: 'C:\\Users\\kevine\\AppData\\Local\\Temp\\opencode\\chrome-probe2', args: ['--no-sandbox','--disable-gpu'] })
const p = await b.newPage()
await p.setViewport({ width: 1440, height: 900 })
await p.goto('http://localhost:5173/', { waitUntil: 'networkidle2', timeout: 60000 }).catch(()=>{})
await new Promise(r=>setTimeout(r,1500))
const out = await p.evaluate(() => ({
  tiltCards: document.querySelectorAll('.rnet-tilt').length,
  floats: document.querySelectorAll('.rnet-float').length,
  heroIsInSection: (() => { const s = document.querySelector('section'); return s ? s.classList.contains('relative') : false })(),
}))
console.log(JSON.stringify(out))
await b.close()
