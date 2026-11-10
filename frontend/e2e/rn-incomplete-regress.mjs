import puppeteer from 'puppeteer-core'
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
const browser=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']})
const page=await browser.newPage(); await page.setViewport({width:1440,height:1000})
await page.goto('http://localhost:5173/login',{waitUntil:'networkidle2',timeout:60000})
await page.evaluate((e,p)=>{const set=(el,v)=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(el,v);el.dispatchEvent(new Event('input',{bubbles:true}))};
 const ins=[...document.querySelectorAll('input')];const id=ins.find(i=>/identifier|email|user/i.test(i.name+i.id+i.placeholder));const pw=ins.find(i=>i.type==='password');if(id)set(id,e);if(pw)set(pw,p)},process.argv[2],'Test@12345')
await sleep(400)
await page.evaluate(()=>{const f=[...document.querySelectorAll('form')].find(x=>x.querySelector('input[type=password]'));const b=f&&[...f.querySelectorAll('button[type=submit]')].find(x=>!x.disabled);if(b)b.click()})
await sleep(3000)
console.log((await page.url()).replace('http://localhost:5173','').startsWith('/setup') ? 'PASS' : 'FAIL',
  'incomplete profile still routed to /setup ::', (await page.url()).replace('http://localhost:5173',''))
await browser.close()
