import puppeteer from 'puppeteer-core'
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const b = await puppeteer.launch({ executablePath: CHROME, headless: true, userDataDir: 'C:\\Users\\kevine\\AppData\\Local\\Temp\\opencode\\chrome-probe-exp', args: ['--no-sandbox','--disable-gpu'] })
const p = await b.newPage()
await p.setViewport({ width: 1440, height: 900 })
await p.goto('http://localhost:5173/experiences/browse', { waitUntil: 'networkidle2', timeout: 60000 }).catch(()=>{})
await new Promise(r=>setTimeout(r, 2500))
const out = await p.evaluate(() => ({
  slideImgs: document.querySelectorAll('.rnet-hero-slide').length,
  dots: [...document.querySelectorAll('button')].filter(x => x.getAttribute('aria-label')?.startsWith('Go to slide')).length,
  headline: document.querySelector('h1')?.innerText?.slice(0, 60) || null,
  searchInput: !!document.querySelector('input[placeholder*="Search experiences"]'),
  chips: [...document.querySelectorAll('button')].filter(x => /^All$|^[a-z]+$/i.test(x.innerText?.trim()||'') ).length,
  cards: document.querySelectorAll('.rd-stagger > *').length,
  heroSlides: document.querySelectorAll('[class*="hero-slide"]').length,
  errors: {
    pageErrs: [],
  }
}))
p.on('pageerror', e => { out.errors.pageErrs.push(String(e)) })
await new Promise(r=>setTimeout(r,800))
console.log(JSON.stringify(out, null, 2))
await b.close()