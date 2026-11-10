/** Regression check for the ProtectedRoute setup-exit change. */
import puppeteer from 'puppeteer-core'
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
const email=process.argv[2], pw='Test@12345'
const browser=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']})
const page=await browser.newPage(); await page.setViewport({width:1440,height:1000})
const path=()=>page.url().replace('http://localhost:5173','')
const results=[];const check=(n,p,d='')=>{results.push(p);console.log(`${p?'PASS':'FAIL'}  ${n}${d?' :: '+d:''}`)}
const login=async()=>{
  await page.goto('http://localhost:5173/login',{waitUntil:'networkidle2',timeout:60000})
  await page.evaluate((e,p)=>{const set=(el,v)=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(el,v);el.dispatchEvent(new Event('input',{bubbles:true}))};
   const ins=[...document.querySelectorAll('input')];const id=ins.find(i=>/identifier|email|user/i.test(i.name+i.id+i.placeholder));const pw2=ins.find(i=>i.type==='password');if(id)set(id,e);if(pw2)set(pw2,p)},email,pw)
  await sleep(400)
  await page.evaluate(()=>{const f=[...document.querySelectorAll('form')].find(x=>x.querySelector('input[type=password]'));const b=f&&[...f.querySelectorAll('button[type=submit]')].find(x=>!x.disabled);if(b)b.click()})
  await sleep(3000)
}
// 1. A member with a completed profile logging in normally still reaches their portal.
await login()
check('completed-profile login reaches the member portal', path()==='/discover', path())
// 2. Going back to /setup must bounce out again (guard still works).
await page.goto('http://localhost:5173/setup',{waitUntil:'networkidle2'})
await sleep(2500)
check('completed profile is still redirected away from /setup', path()==='/discover', path())
// 3. The guard flag must not be stuck: a fresh visit to a normal page works.
await page.goto('http://localhost:5173/moments',{waitUntil:'networkidle2'})
await sleep(2000)
check('member pages still reachable afterwards', path()==='/moments', path())
// 4. And /setup still bounces (flag really was released).
await page.goto('http://localhost:5173/setup',{waitUntil:'networkidle2'})
await sleep(2500)
check('guard flag released (no stuck bypass)', path()==='/discover', path())
console.log(`\n${results.filter(Boolean).length}/${results.length} checks passed`)
await browser.close()
process.exit(results.every(Boolean)?0:1)
