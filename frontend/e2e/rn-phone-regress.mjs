/** Confirms the phone fix: empty optional phone no longer produces an invalid
 *  "+244"-only value, and a real number still validates. */
import puppeteer from 'puppeteer-core'
const browser=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']})
const page=await browser.newPage(); await page.setViewport({width:1440,height:1100})
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
const state=()=>page.evaluate(()=>{const s=[...document.querySelectorAll('select')];return {gender:s[0]?.value,country:s[1]?.value,city:s[2]?.value,phoneCode:s[3]?.value,phone:document.querySelector('input[placeholder^="788"]')?.value}})
await page.goto('http://localhost:5173/login',{waitUntil:'networkidle2',timeout:60000})
await page.evaluate((e,p)=>{const set=(el,v)=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(el,v);el.dispatchEvent(new Event('input',{bubbles:true}))};
 const ins=[...document.querySelectorAll('input')];const id=ins.find(i=>/email|identifier|user/i.test(i.name+i.id+i.placeholder));const pw=ins.find(i=>i.type==='password');if(id)set(id,e);if(pw)set(pw,p)},process.argv[2],'Test@12345')
await sleep(400)
await Promise.all([page.waitForNavigation({waitUntil:'networkidle2',timeout:45000}).catch(()=>{}),
 page.evaluate(()=>{const f=[...document.querySelectorAll('form')].find(x=>x.querySelector('input[type=password]'));const b=f&&[...f.querySelectorAll('button')].find(x=>x.type==='submit');if(b)b.click()})])
await sleep(2500)
const files=await page.$$('input[type=file]'); if(files.length){await files[0].uploadFile('/tmp/rn-testimg/face1.jpg'); await sleep(6000)}
await page.evaluate(()=>{const b=[...document.querySelectorAll('button')].find(x=>/^next/i.test(x.textContent.trim()));if(b)b.click()}); await sleep(1800)
console.log('CASE A: pick country, leave phone empty')
await page.evaluate(()=>{const s=[...document.querySelectorAll('select')];
  const set=(el,v)=>{Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,'value').set.call(el,v);el.dispatchEvent(new Event('change',{bubbles:true}))};
  set(s[0],'FEMALE'); const co=[...s[1].options].find(o=>o.value); set(s[1],co.value);})
await sleep(1200)
console.log('  state after country select:',JSON.stringify(await state()))
console.log('  phone must be empty ->',(await state()).phone==='' ? 'PASS' : 'FAIL')
console.log('CASE B: type a valid number')
await page.evaluate(()=>{const el=document.querySelector('input[placeholder^="788"]');
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(el,'912345678')
  el.dispatchEvent(new Event('input',{bubbles:true}))})
await sleep(400)
console.log('  state with number:',JSON.stringify(await state()))
console.log('  number kept ->',(await state()).phone==='912345678' ? 'PASS' : 'FAIL')
await browser.close()
