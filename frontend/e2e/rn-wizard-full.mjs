/** Completes the whole Individual setup wizard for real and reports each step. */
import puppeteer from 'puppeteer-core'
const email=process.argv[2], pw=process.argv[3]||'Test@12345'
const photo=process.argv[4]||'/tmp/rn-testimg/face1.jpg'
const browser=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']})
const page=await browser.newPage(); await page.setViewport({width:1440,height:900})
page.on('pageerror',e=>console.log('  [pageerror]',String(e).slice(0,160)))
page.on('response',async r=>{const u=r.url(); if(/\/api\/(setup|profile|me|ai)/.test(u)){
  let body=''
  if(r.status()>=400){ try{ body=(await r.text()).slice(0,400) }catch(e){} }
  console.log(`  [api ${r.status()}] ${r.request().method()} ${u.replace('http://localhost:5173','').slice(0,70)}${body?' :: '+body:''}`)}})
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
const title=()=>page.evaluate(()=>{const h=document.querySelector('h1');return h?h.textContent.trim():''})
await page.goto('http://localhost:5173/login',{waitUntil:'networkidle2',timeout:60000})
await page.evaluate((e,p)=>{const set=(el,v)=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(el,v);el.dispatchEvent(new Event('input',{bubbles:true}))};
 const ins=[...document.querySelectorAll('input')];const id=ins.find(i=>/email|identifier|user/i.test(i.name+i.id+i.placeholder));const pw2=ins.find(i=>i.type==='password');if(id)set(id,e);if(pw2)set(pw2,p)},email,pw)
await sleep(400)
await Promise.all([page.waitForNavigation({waitUntil:'networkidle2',timeout:45000}).catch(()=>{}),
 page.evaluate(()=>{const f=[...document.querySelectorAll('form')].find(x=>x.querySelector('input[type=password]'));const b=f&&[...f.querySelectorAll('button')].find(x=>x.type==='submit');if(b)b.click()})])
await sleep(2500)
console.log('login ->',page.url().replace('http://localhost:5173',''))
console.log('intent in storage:',await page.evaluate(()=>sessionStorage.getItem('roadnet_intended_destination')))
const seen=[]
for(let i=0;i<10;i++){
  if(!page.url().includes('/setup')) break
  const t=await title()
  if(!seen.includes(t)) seen.push(t)
  // step 0: upload a photo first
  if(/photo/i.test(t)){
    const inputs=await page.$$('input[type=file]')
    if(inputs.length){ await inputs[0].uploadFile(photo); console.log(`  uploaded photo -> ${photo}`); await sleep(6000) }
  }
  // Fill whatever the current step actually requires, using real option labels.
  const filled = await page.evaluate(() => {
    const title = document.querySelector('h1')?.textContent || ''
    const bs = () => [...document.querySelectorAll('button[type=button]')]
    const clickExact = (re, pick = 0) => {
      const m = bs().filter((b) => re.test(b.textContent.trim()))
      if (m[pick]) { m[pick].click(); return m[pick].textContent.trim().slice(0, 22) }
      return null
    }
    const out = []
    if (/personal/i.test(title)) {
      // gender select
      const sels = [...document.querySelectorAll('select')]
      const setSel = (el, v) => {
        Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set.call(el, v)
        el.dispatchEvent(new Event('change', { bubbles: true }))
      }
      const setTxt = (el, v) => {
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, v)
        el.dispatchEvent(new Event('input', { bubbles: true }))
        el.dispatchEvent(new Event('change', { bubbles: true }))
      }
      const g = sels[0]
      if (g && !g.value) {
        const o = [...g.options].find((x) => x.value && /female|male|non/i.test(x.value))
        if (o) { setSel(g, o.value); out.push('gender=' + o.value) }
      }
      // dob date
      const dob = document.querySelector('input[type=date]')
      if (dob && !dob.value) { setTxt(dob, '1995-05-05'); out.push('dob=1995-05-05') }
    }
    if (/interest/i.test(title)) {
      const i = clickExact(/^(Art|Music|Travel|Food|Culture|Nature|Photography)$/)
      if (i) out.push('interest=' + i)
      const b = clickExact(/^(Find a meaningful relationship|Find a marriage partner|Meet new people|Make international connections|Discover experiences|Offer experiences\/services)$/)
      if (b) out.push('brings=' + b)
    }
    if (/preference/i.test(title)) {
      const i = clickExact(/^(Marriage|Serious relationship|Dating|Friendship|Companionship|Long-distance relationship|Diaspora connection|Cultural exchange|Shared experiences)$/)
      if (i) out.push('intention=' + i)
      const g = clickExact(/^(Local|National|Regional|Diaspora|Cross-Border|Intercontinental|Global)$/)
      if (g) out.push('geo=' + g)
    }
    if (/language/i.test(title)) {
      const sel = document.querySelector('select')
      if (sel && sel.options.length > 1) {
        const opt = [...sel.options].find((o) => o.value)
        if (opt) {
          Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set.call(sel, opt.value)
          sel.dispatchEvent(new Event('change', { bubbles: true }))
          out.push('language=' + opt.value)
        }
      }
    }
    return out
  })
  if (filled.length) console.log('     filled:', JSON.stringify(filled))
  const acted=await page.evaluate(()=>{
    const skip=[...document.querySelectorAll('button')].find(b=>/skip this step/i.test(b.textContent))
    if(skip){skip.click();return 'Skip'}
    const form=[...document.querySelectorAll('form')].find(f=>f.querySelector('button[type=submit]'))
    const btn=form&&[...form.querySelectorAll('button[type=submit]')].find(b=>!b.disabled)
    if(btn){btn.click();return btn.textContent.trim().slice(0,18)}
    return null})
  console.log(`  step "${t}" -> ${acted}`)
  await sleep(2500)
  if(!acted) break
  const err=await page.evaluate(()=>{const m=document.body.innerText.match(/(Please add your profile photo[^\n]*|We couldn[^\n]*|[A-Z][^\n]*required[^\n]*)/);return m?m[0]:''})
  if(err) console.log(`     inline error: ${err}`)
  if(acted && !err){
    const stuck=await page.evaluate(()=>document.querySelector('h1')?.textContent.trim()||'')
    if(stuck===t){
      const msgs=await page.evaluate(()=>{
        const pick=[...document.querySelectorAll('p,span,label')].map(e=>e.textContent.trim())
          .filter(x=>/required|must be|enter|select .* to continue|choose|18\+/i.test(x)&&x.length<70)
        return [...new Set(pick)].slice(0,6)})
      if(msgs.length) console.log('     field errors:', JSON.stringify(msgs))
    }
  }
}
console.log('\nsteps visited:',JSON.stringify(seen))
console.log('final url:',page.url().replace('http://localhost:5173',''))
await page.screenshot({path:'/tmp/wizard-final.png'})
await browser.close()