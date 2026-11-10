/**
 * Divorce (connection dissolution) — full spec verification.
 *
 * Runs against the live stack (backend :8080, dev frontend :5173, real
 * Postgres) in a real browser. Covers every bullet of the feature spec:
 *
 *   1. either party raises a request: PENDING, 7-day deadline, nobody moved
 *   2. chat stays usable by both sides for as long as it is pending
 *   3. only the initiator can cancel, and cancelling leaves the connection
 *      active — a new request can be raised afterwards
 *   4. the respondent accepts: connection dissolves, both are notified,
 *      both leave each other's active list, the chat locks
 *   5. the deadline passes with no reply: the scheduled job dissolves it
 *      (proved by the real cron firing, plus the admin endpoint that runs the
 *      same method on demand)
 *   6. a second request while one is open is refused
 *   7. every later action on a dissolved connection is refused
 *   8. the wrong party cannot cancel or accept
 *   9. both users become eligible to reappear in each other's Discover feed
 *
 * Bullet 9 is checked deterministically: the Discover feed only ever returns
 * its top six, so the two test accounts are given Spanish as a shared
 * language. The candidate pool for `language=Spanish` is then four while they
 * are connected and five once they are not — both below the six the feed
 * returns, and both at or above the three that would trigger the feed's
 * fallback relaxation, so membership of that pool is decided purely by whether
 * the pair is connected, never by compatibility ranking.
 *
 * State the run changes (two connection rows, divorce rows, allowance rows,
 * the shared test language) is reset at the start so re-runs begin from the
 * same place.
 */
import puppeteer from 'puppeteer-core'
import { execSync } from 'node:child_process'
import { getToken, openSession } from './_session.mjs'

const APP = 'http://localhost:5173'
const API = 'http://localhost:8080'
const LOG = '/tmp/roadnet-final.log'

const A = { id: 379, email: 'rnlikerztlgp@example.com', pw: 'Test@12345' }   // initiator
const B = { id: 376, email: 'rnlikehxnws@example.com', pw: 'Test@12345' }    // respondent
const OUT = { id: 369, email: 'rnlikermqf@example.com', pw: 'Test@12345' }   // outsider
const C = { id: 374, email: 'rnlikeglvwkmi@example.com', pw: 'Test@12345' }  // auto: initiator
const D = { id: 375, email: 'rnlikevchwzcl@example.com', pw: 'Test@12345' }  // auto: respondent
const E = { id: 364, email: 'rnlikeriqbzs@example.com', pw: 'Test@12345' }   // cron: initiator
const F = { id: 373, email: 'freelimitqa@example.com', pw: 'Test@12345' }   // cron: respondent
const ADMIN = { email: 'admin@gmail.com', pw: 'Admin@12345' }

const MAIN = 73    // A <-> B, the main flow
const AUTO = 74    // C <-> D, admin-triggered sweep
const CRON = 75    // E <-> F, the real scheduled job
const LANG = 5     // languages_seeded Spanish, the pool pin

let failures = 0
const PASS = (m) => console.log(`PASS  ${m}`)
const FAIL = (m) => { failures++; console.log(`FAIL  ${m}`) }
const OK = (c, l, d = '') => (c ? PASS(`${l}${d ? ` -- ${d}` : ''}`) : FAIL(`${l}${d ? ` -- ${d}` : ''}`))
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const sql = (q) => execSync(`psql -h localhost -U postgres -d roadnet_platform2 -tA -c "${q}"`, {
  env: { ...process.env, PGPASSWORD: 'postgres123' }, encoding: 'utf-8',
}).trim()

const call = async (path, method = 'GET', body, token) => {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: body ? JSON.stringify(body) : undefined,
  })
  const t = await res.text()
  let j = null; try { j = JSON.parse(t) } catch { /* raw */ }
  return { status: res.status, body: j ?? t }
}
const msg = (token, conn, content) =>
  call(`/api/chat/${conn}/messages`, 'POST', { content, protectedMessage: false }, token)
const feed = async (token, q = 'language=Spanish') => {
  const r = await call(`/api/discover?page=0&size=6&${q}`, 'GET', undefined, token)
  return (r.body?.candidates || []).map((u) => u.id)
}
const logHas = (re) => {
  try {
    const out = execSync(`grep -a -E ${JSON.stringify(re)} ${LOG} | tail -3`, { encoding: 'utf-8' })
    return out.trim()
  } catch { return '' }
}
const notifTypes = (userId) =>
  sql(`select string_agg(type, ',' order by id) from notifications where user_id = ${userId} and type like 'DIVORCE%'`)

const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome', headless: 'new',
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu'],
})
const page = await browser.newPage()
await page.setViewport({ width: 1440, height: 950 })
const pageErrors = []
page.on('pageerror', (e) => pageErrors.push(String(e).slice(0, 160)))
const body = () => page.evaluate(() => document.body.innerText.replace(/\s+/g, ' '))
const clickText = async (selector, re) => {
  const found = await page.evaluate((sel, src) => {
    const rx = new RegExp(src)
    const el = [...document.querySelectorAll(sel)].find((n) => rx.test(n.innerText || n.value || ''))
    if (!el) return false
    el.click()
    return true
  }, selector, re.source)
  if (found) await sleep(900)
  return found
}
const waitFor = async (re, ms = 6000) => {
  const end = Date.now() + ms
  let text = ''
  while (Date.now() < end) {
    text = await body()
    if (re.test(text)) return text
    await sleep(250)
  }
  return text
}
const composerUsable = async () => page.evaluate(() => {
  const el = document.getElementById('composer-text')
  return !!el && !el.disabled && !el.readOnly
})
/** The verification cron fires on seconds 0 and 30; wait for a quiet part of
 *  the minute so nothing can win the race between ageing the request and
 *  calling the sweep that is under test. */
const waitQuietSecond = async () => {
  for (;;) {
    const s = new Date().getSeconds()
    if (s >= 3 && s <= 27) return
    await sleep(150)
  }
}

let tA, tB, tOut, tC, tD, tE, tF, tAdmin
let reqId

try {
  // ─── setup: a clean, re-runnable state ─────────────────────────────────────
  console.log('\n── setup ─────────────────────────────────────────────────')
  sql(`delete from divorce_requests where connection_id in (${MAIN}, ${AUTO}, ${CRON})`)
  sql(`update connections set active = true, dissolved_by = null, dissolved_at = null
       where id in (${MAIN}, ${AUTO}, ${CRON})`)
  sql(`insert into connections (connection_code, active, connection_type, created_at, useraid, userbid)
       select 'RD-2026-DAUTO2', true, 'MATCH', now(), ${E.id}, ${F.id}
       where not exists (select 1 from connections where connection_code = 'RD-2026-DAUTO2')`)
  sql(`update connections set active = true, dissolved_by = null, dissolved_at = null
       where connection_code = 'RD-2026-DAUTO2'`)
  sql(`insert into user_languages (user_id, language_id)
       select u.id, ${LANG} from users u where u.id in (${A.id}, ${B.id}, ${E.id}, ${F.id})
       and not exists (select 1 from user_languages l where l.user_id = u.id and l.language_id = ${LANG})`)
  sql(`delete from message_allowance where user_id in (${A.id}, ${B.id}, ${C.id}, ${D.id}, ${E.id}, ${F.id})`)

  tA = await getToken(A.email, A.pw)
  tB = await getToken(B.email, B.pw)
  tOut = await getToken(OUT.email, OUT.pw)
  tC = await getToken(C.email, C.pw)
  tD = await getToken(D.email, D.pw)
  tE = await getToken(E.email, E.pw)
  tF = await getToken(F.email, F.pw)
  tAdmin = await getToken(ADMIN.email, ADMIN.pw)
  console.log(`tokens ok; connections ${MAIN}/${AUTO}/${CRON} active=${sql(`select active from connections where id = ${MAIN}`)}`)

  // ─── bullet 9 (before): the connected pair is out of each other's feed ────
  console.log('\n── 9 before: connected pair excluded from Discover ──────')
  const feedABefore = await feed(tA)
  const feedBBefore = await feed(tB)
  OK(!feedABefore.includes(B.id), `A's Discover pool excludes connected B`,
    `pool=${feedABefore.join(',')}`)
  OK(!feedBBefore.includes(A.id), `B's Discover pool excludes connected A`,
    `pool=${feedBBefore.join(',')}`)
  OK(feedABefore.includes(E.id), `the same query does return an unconnected control`,
    `control ${E.id} present`)
  OK(feedABefore.length >= 3, `pool is large enough that no fallback relaxation kicks in`,
    `n=${feedABefore.length}`)

  // ─── bullet 1: the request opens, and nothing moves ───────────────────────
  console.log('\n── 1: initiate ───────────────────────────────────────────')
  const init = await call(`/api/connections/${MAIN}/divorce`, 'POST', {}, tA)
  OK(init.status === 200, 'initiator raises the request', `HTTP ${init.status}`)
  reqId = init.body?.id
  OK(init.body?.status === 'PENDING', 'the request is PENDING', init.body?.status)
  OK(init.body?.initiatorUserId === A.id && init.body?.respondentUserId === B.id,
    'the parties are recorded as initiator/respondent',
    `${init.body?.initiatorUserId}->${init.body?.respondentUserId}`)
  const dl = init.body?.deadlineAtEpochMs ? new Date(init.body.deadlineAtEpochMs) : null
  const expect7 = Date.now() + 7 * 86400000
  OK(!!dl && Math.abs(dl.getTime() - expect7) < 5 * 60000, 'the deadline is 7 days out',
    dl ? dl.toISOString() : 'none')
  OK(init.body?.canCancel === true && init.body?.canAccept === false,
    'the initiator may cancel, not accept')
  OK(init.body?.connectionActive === true, 'the connection is still active')

  const peerView = await call(`/api/divorce-requests/${reqId}`, 'GET', undefined, tB)
  OK(peerView.status === 200 && peerView.body?.canAccept === true && peerView.body?.canCancel === false,
    'the respondent may accept, not cancel', `HTTP ${peerView.status}`)
  const stateA = await call(`/api/connections/${MAIN}/divorce`, 'GET', undefined, tA)
  OK(stateA.status === 200 && stateA.body?.request?.id === reqId,
    'the pending state is readable on the connection', `HTTP ${stateA.status}`)
  const outsider = await call(`/api/divorce-requests/${reqId}`, 'GET', undefined, tOut)
  OK(outsider.status === 403, 'a third party cannot read the request', `HTTP ${outsider.status}`)

  // ─── bullet 2: the chat is untouched while it is pending ──────────────────
  console.log('\n── 2: chat stays usable while pending ────────────────────')
  const mA = await msg(tA, MAIN, 'still here while you decide (initiator)')
  const mB = await msg(tB, MAIN, 'still here too (respondent)')
  OK(mA.status >= 200 && mA.status < 300, 'the initiator can still send', `HTTP ${mA.status}`)
  OK(mB.status >= 200 && mB.status < 300, 'the respondent can still send', `HTTP ${mB.status}`)
  const thread = await call(`/api/chat/${MAIN}/messages`, 'GET', undefined, tA)
  const texts = JSON.stringify(thread.body)
  OK(thread.status === 200 && texts.includes('still here while you decide'),
    'the thread still loads for both', `HTTP ${thread.status}`)

  // ─── bullet 8: the wrong party changes nothing ────────────────────────────
  console.log('\n── 8: wrong party ────────────────────────────────────────')
  const wrongCancel = await call(`/api/divorce-requests/${reqId}/cancel`, 'PUT', {}, tB)
  OK(wrongCancel.status === 403, 'the respondent cannot cancel', `HTTP ${wrongCancel.status}`)
  const wrongAccept = await call(`/api/divorce-requests/${reqId}/accept`, 'PUT', {}, tA)
  OK(wrongAccept.status === 403, 'the initiator cannot accept', `HTTP ${wrongAccept.status}`)
  OK(sql(`select status from divorce_requests where id = ${reqId}`) === 'PENDING'
    && sql(`select active from connections where id = ${MAIN}`) === 't',
    'neither wrong-party attempt moved anything')

  // ─── bullet 6: only one request at a time ─────────────────────────────────
  console.log('\n── 6: a second request while one is open ─────────────────')
  const dupA = await call(`/api/connections/${MAIN}/divorce`, 'POST', {}, tA)
  const dupB = await call(`/api/connections/${MAIN}/divorce`, 'POST', {}, tB)
  OK(dupA.status === 409, 'the initiator asking again is refused', `HTTP ${dupA.status}`)
  OK(dupB.status === 409, 'the respondent asking instead is refused', `HTTP ${dupB.status}`)
  OK(dupA.body?.message !== dupB.body?.message && dupA.body?.message && dupB.body?.message,
    'each side gets the message written for its side',
    `A="${dupA.body?.message}" B="${dupB.body?.message}"`)
  OK(sql(`select count(*) from divorce_requests where connection_id = ${MAIN}`) === '1',
    'still exactly one request on the connection')

  // ─── bullets 3 + 5 UI: the initiator's view, then cancel ──────────────────
  console.log('\n── 3 UI: initiator sees the wait + cancel ────────────────')
  await openSession(page, A.email, A.pw, sleep)
  await page.goto(`${APP}/connection?connection=${MAIN}`, { waitUntil: 'domcontentloaded' })
  await sleep(2500)
  let txt = await waitFor(/Waiting for/)
  OK(/Waiting for .+ to respond/.test(txt), 'initiator sees they are waiting on the other person',
    (txt.match(/Waiting for .+ to respond/) || [''])[0])
  OK(/from now/.test(txt), 'initiator sees the deadline countdown',
    (txt.match(/ends .+ from now/) || [''])[0])
  OK(await composerUsable(), 'the chat is still writable while they wait')
  const cancelledUI = await clickText('button', /^Cancel request$/)
  OK(cancelledUI, 'initiator can cancel from the thread')
  txt = await waitFor(/Request withdrawn|Divorce/)
  OK(/Request withdrawn\. Your connection continues\./.test(txt), 'cancel confirms the connection continues',
    (txt.match(/Request withdrawn[^]*?continues\./) || [''])[0])

  // ─── bullet 3: cancelled, intact, and reopenable ──────────────────────────
  console.log('\n── 3: cancel leaves the connection alive ─────────────────')
  const afterCancel = await call(`/api/divorce-requests/${reqId}`, 'GET', undefined, tA)
  OK(afterCancel.body?.status === 'CANCELLED', 'the request is CANCELLED', afterCancel.body?.status)
  OK(sql(`select active from connections where id = ${MAIN}`) === 't',
    'the connection is still active')
  const listA = await call('/api/connection', 'GET', undefined, tA)
  OK((listA.body?.connections || []).some((c) => c.connectionId === MAIN),
    'the thread is still in the initiator\'s list')
  OK(notifTypes(B.id).includes('DIVORCE_CANCELLED'), 'the other side is told it was withdrawn',
    notifTypes(B.id))

  const reopen = await call(`/api/connections/${MAIN}/divorce`, 'POST', {}, tA)
  OK(reopen.status === 200 && reopen.body?.status === 'PENDING',
    'a fresh request can be raised afterwards', `HTTP ${reopen.status}`)
  reqId = reopen.body.id

  // ─── bullets 4 + UI: the respondent's view, then accept ───────────────────
  console.log('\n── 4 UI: respondent decides ──────────────────────────────')
  await openSession(page, B.email, B.pw, sleep)
  await page.goto(`${APP}/connection?connection=${MAIN}`, { waitUntil: 'domcontentloaded' })
  await sleep(2500)
  txt = await waitFor(/asked to end your connection/)
  OK(/asked to end your connection/.test(txt), 'respondent sees who asked and why',
    (txt.match(/asked to end your connection/) || [''])[0])
  OK(/ends automatically in \d+d \d+h/.test(txt), 'respondent sees the auto-accept deadline',
    (txt.match(/ends automatically in \d+d \d+h/) || [''])[0])
  OK(await composerUsable(), 'the chat is still writable for the respondent')
  const hasAccept = await clickText('button', /^Accept & end connection$/)
  OK(hasAccept, 'respondent is offered Accept & end connection')
  txt = await waitFor(/Connection ended\./)
  OK(/Connection ended\./.test(txt), 'accepting confirms the connection ended', 'toast shown')

  // ─── bullet 4: the dissolution itself ─────────────────────────────────────
  console.log('\n── 4: the connection is gone ─────────────────────────────')
  OK(sql(`select active from connections where id = ${MAIN}`) === 'f',
    'the connection row is inactive')
  OK(sql(`select dissolved_by from connections where id = ${MAIN}`) === String(B.id),
    'it records who caused it', sql(`select dissolved_by from connections where id = ${MAIN}`))
  OK(sql(`select dissolved_at is not null from connections where id = ${MAIN}`) === 't',
    'it records when')
  const reqRow = sql(`select status||'|'||(resolved_at is not null) from divorce_requests where id = ${reqId}`)
  OK(reqRow === 'ACCEPTED|true', 'the request is ACCEPTED with a resolution time', reqRow)
  OK(notifTypes(A.id).includes('DIVORCE_COMPLETED'), 'the initiator got the in-app notification',
    notifTypes(A.id))
  OK(notifTypes(B.id).includes('DIVORCE_COMPLETED'), 'the respondent got the in-app notification',
    notifTypes(B.id))
  const mailA = logHas(`\\[MAIL\\].*${A.email.split('@')[0]}`)
  const mailB = logHas(`\\[MAIL\\].*${B.email.split('@')[0]}`)
  OK(!!mailA, 'the email leg ran for the initiator', mailA.slice(0, 110) || 'nothing logged')
  OK(!!mailB, 'the email leg ran for the respondent', mailB.slice(0, 110) || 'nothing logged')

  const listAfterA = await call('/api/connection', 'GET', undefined, tA)
  const listAfterB = await call('/api/connection', 'GET', undefined, tB)
  OK(!(listAfterA.body?.connections || []).some((c) => c.connectionId === MAIN),
    'it left the initiator\'s active list')
  OK(!(listAfterB.body?.connections || []).some((c) => c.connectionId === MAIN),
    'it left the respondent\'s active list')
  const closedMsg = await msg(tA, MAIN, 'one last word')
  OK(closedMsg.status === 400 && /no longer active/i.test(String(closedMsg.body?.message || '')),
    'the chat is closed', `HTTP ${closedMsg.status} ${JSON.stringify(closedMsg.body)}`)

  // ─── bullet 7: nothing else can move it ───────────────────────────────────
  console.log('\n── 7: further actions on a dissolved connection ──────────')
  const again = await call(`/api/connections/${MAIN}/divorce`, 'POST', {}, tA)
  const cancelGone = await call(`/api/divorce-requests/${reqId}/cancel`, 'PUT', {}, tA)
  const acceptGone = await call(`/api/divorce-requests/${reqId}/accept`, 'PUT', {}, tB)
  OK(again.status === 400, 'raising a new request is refused', `HTTP ${again.status}`)
  OK(cancelGone.status === 400, 'cancelling is refused', `HTTP ${cancelGone.status}`)
  OK(acceptGone.status === 400, 'accepting again is refused', `HTTP ${acceptGone.status}`)
  OK(sql(`select active from connections where id = ${MAIN}`) === 'f',
    'the connection is still dissolved')

  // ─── bullet 9 (after): both are eligible again ────────────────────────────
  console.log('\n── 9 after: back in each other\'s Discover feed ──────────')
  const feedAAfter = await feed(tA)
  const feedBAfter = await feed(tB)
  OK(feedAAfter.includes(B.id), `B is back in A's Discover pool`, `pool=${feedAAfter.join(',')}`)
  OK(feedBAfter.includes(A.id), `A is back in B's Discover pool`, `pool=${feedBAfter.join(',')}`)
  OK(feedAAfter.length === feedABefore.length + 1 && feedBAfter.length === feedBBefore.length + 1,
    'the pool grew by exactly the one person who became reachable again',
    `A ${feedABefore.length}->${feedAAfter.length}, B ${feedBBefore.length}->${feedBAfter.length}`)

  // ─── bullet 5 (manual): the sweep on demand ───────────────────────────────
  console.log('\n── 5: auto-acceptance, admin trigger ────────────────────')
  const autoInit = await call(`/api/connections/${AUTO}/divorce`, 'POST', {}, tC)
  OK(autoInit.status === 200, 'a second pair opens a request', `HTTP ${autoInit.status}`)
  const autoReq = autoInit.body.id
  await waitQuietSecond()
  sql(`update divorce_requests set deadline_at = now() - interval '1 hour' where id = ${autoReq}`)
  const sweep = await call('/api/admin/divorce/auto-accept/run', 'POST', {}, tAdmin)
  OK(sweep.status === 200 && sweep.body?.dissolved >= 1,
    'the admin endpoint runs the sweep and ends the overdue request',
    `HTTP ${sweep.status} dissolved=${sweep.body?.dissolved}`)
  OK(sql(`select active from connections where id = ${AUTO}`) === 'f',
    'the connection dissolved with nobody clicking')
  OK(sql(`select dissolved_by from connections where id = ${AUTO}`) === 'SYSTEM_AUTO_ACCEPT',
    'it is attributed to the system, not to a person')
  OK(sql(`select status from divorce_requests where id = ${autoReq}`) === 'AUTO_ACCEPTED',
    'the request is AUTO_ACCEPTED')
  OK(notifTypes(C.id).includes('DIVORCE_COMPLETED') && notifTypes(D.id).includes('DIVORCE_COMPLETED'),
    'both were notified', `C=${notifTypes(C.id)} D=${notifTypes(D.id)}`)
  const rerun = await call('/api/admin/divorce/auto-accept/run', 'POST', {}, tAdmin)
  OK(rerun.status === 200 && rerun.body?.dissolved === 0, 'running it again is a no-op',
    `dissolved=${rerun.body?.dissolved}`)
  const asUser = await call('/api/admin/divorce/auto-accept/run', 'POST', {}, tA)
  OK(asUser.status === 403, 'the endpoint is admin-only', `HTTP ${asUser.status}`)
  OK((await msg(tC, AUTO, 'last words')).status === 400, 'that chat is closed too')

  // ─── bullet 5 (real job): the cron fires by itself ────────────────────────
  console.log('\n── 5: the scheduled job fires on its own (30s cron) ──────')
  const cronInit = await call(`/api/connections/${CRON}/divorce`, 'POST', {}, tE)
  OK(cronInit.status === 200, 'a third pair opens a request', `HTTP ${cronInit.status}`)
  const cronReq = cronInit.body.id
  sql(`update divorce_requests set deadline_at = now() - interval '1 hour' where id = ${cronReq}`)
  const started = Date.now()
  let fired = false
  while (Date.now() - started < 95000) {
    if (sql(`select active from connections where id = ${CRON}`) === 'f') { fired = true; break }
    await sleep(4000)
  }
  OK(fired, 'the @Scheduled job dissolved it with no manual trigger',
    `${Math.round((Date.now() - started) / 1000)}s after the deadline went past`)
  OK(sql(`select dissolved_by from connections where id = ${CRON}`) === 'SYSTEM_AUTO_ACCEPT',
    'the job attributed it to the system')
  OK(sql(`select status from divorce_requests where id = ${cronReq}`) === 'AUTO_ACCEPTED',
    'the request is AUTO_ACCEPTED')
  OK(notifTypes(E.id).includes('DIVORCE_COMPLETED') && notifTypes(F.id).includes('DIVORCE_COMPLETED'),
    'both were notified by the job', `E=${notifTypes(E.id)} F=${notifTypes(F.id)}`)
  const cronLog = logHas('Divorce auto-accept sweep')
  OK(!!cronLog, 'the sweep logged its work', cronLog.slice(0, 120) || 'nothing logged')

  // ─── the confirmation both sides see ──────────────────────────────────────
  console.log('\n── confirmation for both sides ───────────────────────────')
  await openSession(page, A.email, A.pw, sleep)
  await page.goto(`${APP}/notifications`, { waitUntil: 'domcontentloaded' })
  await sleep(2500)
  txt = await body()
  OK(/Connection ended/.test(txt), 'the initiator finds the confirmation in Notifications',
    (txt.match(/Connection ended/) || [''])[0])
  OK(pageErrors.length === 0, 'no uncaught page errors', pageErrors.join(' | ') || 'none')

  console.log('\n── summary ──────────────────────────────────────────────')
  console.log(failures === 0 ? 'ALL CHECKS PASSED' : `${failures} CHECK(S) FAILED`)
  process.exitCode = failures === 0 ? 0 : 1
} catch (e) {
  failures++
  console.log('FAIL  unexpected error --', e?.stack || e)
  process.exitCode = 1
} finally {
  await browser.close().catch(() => {})
}
