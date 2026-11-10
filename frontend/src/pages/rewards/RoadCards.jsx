import { useState, useEffect, useCallback } from 'react'
import { createPortal } from 'react-dom'
import api from '../../api/client'
import { Gift, Send, Inbox, Search, Loader2, CheckCircle2, ArrowLeft, Coffee, Sparkles, UserRound, X, ChevronDown } from 'lucide-react'

const fmtMoney = (v) => Number(v || 0).toLocaleString('en-US')

const CATEGORY_META = {
  SOCIAL: 'bg-red-50 text-red-700 ring-red-200',
  RELATIONSHIP: 'bg-rose-50 text-rose-600 ring-rose-200',
  TICKETS: 'bg-amber-50 text-amber-700 ring-amber-200',
  LIFE: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  PREMIUM: 'bg-brand-50 text-brand-700 ring-brand-200',
}

export default function RoadCards() {
  const [tab, setTab] = useState('catalogue')
  const [category, setCategory] = useState('ALL')
  const PAGE_SIZE = 3
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)
  const [categories, setCategories] = useState([])
  const [cards, setCards] = useState([])
  const [wallet, setWallet] = useState(null)
  const [sent, setSent] = useState([])
  const [received, setReceived] = useState([])
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState(null)

  const [sendCard, setSendCard] = useState(null)
  const [query, setQuery] = useState('')
  const [results, setResults] = useState([])
  const [recipient, setRecipient] = useState(null)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  const load = useCallback(() => {
    setLoading(true)
    Promise.all([
      api.get('/rewards/cards'),
      api.get('/rewards/cards/categories'),
      api.get('/rewards/wallet'),
      api.get('/rewards/cards/sent'),
      api.get('/rewards/cards/received'),
    ])
      .then(([c, cats, w, s, r]) => {
        setCards(c.data || [])
        setCategories(cats.data || [])
        setWallet(w.data)
        setSent(s.data || [])
        setReceived(r.data || [])
      })
      .catch(() => setToast({ kind: 'error', text: 'Failed to load Road Cards.' }))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => { load() }, [load])

  const flash = (text, kind = 'success') => {
    setToast({ text, kind })
    setTimeout(() => setToast(null), 3500)
  }

  useEffect(() => {
    if (!query.trim() || !sendCard) { setResults([]); return }
    const t = setTimeout(() => {
      api.get('/rewards/card-recipients', { params: { q: query.trim() } })
        .then((res) => setResults((res.data || []).filter((r) => !r.self)))
        .catch(() => setResults([]))
    }, 250)
    return () => clearTimeout(t)
  }, [query, sendCard])

  const [sentSuccess, setSentSuccess] = useState(false)
  const [sentInfo, setSentInfo] = useState(null)

  const doSend = async () => {
    if (!recipient) { flash('Choose a recipient.', 'error'); return }
    setBusy(true)
    try {
      await api.post('/rewards/cards/send', { cardId: sendCard.id, recipientId: recipient.id, message })
      setSentInfo({ card: sendCard, recipient })
      setSentSuccess(true)
      setSendCard(null)
      setRecipient(null)
      setMessage('')
      setQuery('')
      setResults([])
      load()
    } catch (err) {
      flash(err.response?.data?.message || 'Could not send card.', 'error')
    } finally { setBusy(false) }
  }

  const doAccept = async (instanceId) => {
    try {
      await api.post(`/rewards/cards/${instanceId}/accept`)
      flash('Card accepted — wallet credited')
      load()
    } catch (err) { flash(err.response?.data?.message || 'Accept failed.', 'error') }
  }

  const doWithdraw = async (instanceId) => {
    try {
      await api.post(`/rewards/cards/${instanceId}/withdraw`)
      flash('Card withdrawn — funds returned')
      load()
    } catch (err) { flash(err.response?.data?.message || 'Withdraw failed.', 'error') }
  }

  return (
    <div className="min-h-screen bg-white">
      <div className="relative overflow-hidden border-b border-slate-100 bg-white">
        <div className="relative mx-auto max-w-5xl px-6 py-8">
          <div className="flex flex-col items-center text-center">
            <span className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary ring-1 ring-primary/15">
              <Gift className="h-3.5 w-3.5" /> Road Cards
            </span>
            <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 lg:text-4xl">
              Gestures that <span className="bg-accent-gradient bg-clip-text text-transparent">speak louder</span>
            </h1>
            <p className="mt-2 max-w-xl text-sm text-slate-500">
              Fund your Road Wallet and send curated experiences — coffee dates, retreats, adventures. Balance: <span className="font-bold text-slate-800">₣{fmtMoney(wallet?.balance)}</span>
            </p>
          </div>
        </div>
      </div>

      <main className="mx-auto max-w-5xl px-6 py-8">
        {/* Pending counts sit on the tabs themselves so a member sees how much
            is waiting for them without switching away from the catalogue. */}
        <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-px">
          {[
            ['catalogue', 'Catalogue', null],
            ['sent', 'Sent', sent.length],
            ['received', 'Received', received.length],
            ['wallet', 'Wallet', null],
          ].map(([k, l, count]) => (
            <button key={k} onClick={() => setTab(k)}
              className={`inline-flex items-center gap-2 rounded-t-xl px-4 py-2.5 text-sm font-semibold transition ${tab === k ? 'border-b-2 border-primary text-slate-500' : 'border-b-2 border-transparent text-slate-500 hover:text-slate-800'}`}>
              {l}
              {count > 0 && (
                <span
                  className={`inline-flex min-w-[1.25rem] items-center justify-center rounded-full px-1.5 py-0.5 text-[11px] font-bold leading-none ${
                    k === 'received'
                      ? 'bg-primary text-white'
                      : 'bg-slate-200 text-slate-700'
                  }`}
                >
                  {count > 99 ? '99+' : count}
                </span>
              )}
            </button>
          ))}
        </div>

        <div className="mt-6">
          {tab === 'catalogue' && (
            <div>
              {/* Catalogue tabs come from the API so the browsing order
                  (Social, Relationship, Tickets, Life, Premium) has one source. */}
              <div className="mb-5 flex flex-wrap gap-2">
                <button
                  onClick={() => { setCategory('ALL'); setVisibleCount(PAGE_SIZE) }}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                    category === 'ALL'
                      ? 'bg-primary text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  All
                </button>
                {categories.map((c) => (
                  <button
                    key={c.category}
                    onClick={() => { setCategory(c.category); setVisibleCount(PAGE_SIZE) }}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                      category === c.category
                        ? 'bg-primary text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {c.label}
                    <span className="ml-1.5 opacity-70">{c.count}</span>
                  </button>
                ))}
              </div>

              {(() => {
                const filteredCards = cards.filter((c) => category === 'ALL' || c.category === category)
                const shownCards = filteredCards.slice(0, visibleCount)
                return (
                  <>
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                      {shownCards.map((c) => (
                <div key={c.id} className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md">
                  <div className="flex items-center justify-between">
                    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-bold ring-1 ${CATEGORY_META[c.category]}`}>{c.categoryLabel}</span>
                    <span className="text-xs text-slate-400">{c.durationMonths > 0 ? `${c.durationMonths}-month validity` : 'one-off'}</span>
                  </div>
                  <h3 className="mt-3 text-lg font-bold text-slate-900">{c.title}</h3>
                  <p className="mt-1 flex-1 text-sm text-slate-500">{c.description}</p>
                  <p className="mt-2 text-xs font-semibold text-primary">{c.appliesTo}</p>
                  {c.limitedEdition && (
                    <p className={`mt-2 inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold ring-1 ${c.soldOut ? 'bg-red-50 text-red-600 ring-red-200' : 'bg-amber-50 text-amber-700 ring-amber-200'}`}>
                      <Sparkles className="h-3.5 w-3.5" /> Limited edition · {c.issued}/{c.totalIssue} issued{c.soldOut ? ' · sold out' : ''}
                    </p>
                  )}
                  <div className="mt-4 flex items-center justify-between">
                    <div>
                      <div className="text-xl font-extrabold text-slate-900">₣{fmtMoney(c.denomination)}</div>
                      {/* 25% of a gifted card is retained by the platform; the
                          recipient is credited the net. Stated up front. */}
                      <p className="text-[11px] font-medium text-slate-400">
                        recipient gets ₣{fmtMoney(Math.floor(c.denomination * 0.75))}
                      </p>
                    </div>
                    <button onClick={() => setSendCard(c)} disabled={c.soldOut}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-40">
                      <Send className="h-4 w-4" /> {c.soldOut ? 'Sold out' : 'Send'}
                    </button>
                  </div>
                </div>
                      ))}
                    </div>
                    {visibleCount < filteredCards.length && (
                      <div className="mt-6 flex justify-center pb-2">
                        <button type="button" onClick={() => setVisibleCount((v) => v + PAGE_SIZE)} className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-6 py-2.5 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 active:scale-95">
                          <span>Show More Cards</span>
                          <ChevronDown className="h-3.5 w-3.5 text-slate-500" />
                        </button>
                      </div>
                    )}
                  </>
                )
              })()}
            </div>
          )}

          {tab === 'sent' && (
            <CardsTable rows={sent} empty="You have not sent any Road Cards yet." badge={CATEGORY_META} onAction={doWithdraw} actionLabel="Withdraw" showDirection={false} />
          )}

          {tab === 'received' && (
            <CardsTable rows={received} empty="No pending cards for you." badge={CATEGORY_META} onAction={doAccept} actionLabel="Accept" showDirection caption="from" />
          )}

          {tab === 'wallet' && (
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="text-xs font-semibold text-slate-500">Balance</div>
                <div className="mt-1 text-3xl font-extrabold text-slate-900">₣{fmtMoney(wallet?.balance)}</div>
                <TopUp onDone={load} onError={(m) => flash(m, 'error')} />
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="text-xs font-semibold text-slate-500">Cards sent</div>
                <div className="mt-1 text-3xl font-extrabold text-slate-900">{wallet?.sentCount || 0}</div>
                <div className="mt-1 text-xs text-slate-400">₣{fmtMoney(wallet?.sentValue)} total value</div>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="text-xs font-semibold text-slate-500">Received value</div>
                <div className="mt-1 text-3xl font-extrabold text-slate-900">₣{fmtMoney(wallet?.receivedValue)}</div>
                <div className="mt-1 text-xs text-slate-400">lifetime card value received</div>
              </div>
            </div>
          )}
        </div>

        {loading && <div className="flex justify-center py-10"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>}
      </main>

      {/* Send modal */}
      {sendCard &&
        createPortal(
          <div className="fixed inset-0 z-[9999] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto" onClick={() => !busy && setSendCard(null)}>
            <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full p-6 text-slate-900 relative border border-slate-200/80 animate-in fade-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto my-auto" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-bold text-slate-900">Send Road Card</h2>
                <button onClick={() => !busy && setSendCard(null)} className="text-slate-400 hover:text-slate-600"><X className="h-5 w-5" /></button>
              </div>
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 mb-4">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-sm font-bold text-slate-900">{sendCard.title}</div>
                    <div className="text-xs text-slate-500 mt-1">{sendCard.description}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-lg font-extrabold text-primary">₣{fmtMoney(sendCard.denomination)}</div>
                    <div className="text-[11px] text-slate-400">recipient gets ₣{fmtMoney(Math.floor(sendCard.denomination * 0.75))}</div>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">Recipient</label>
                  {recipient ? (
                    <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50/50 p-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-200 text-slate-600"><UserRound className="h-5 w-5" /></div>
                        <div>
                          <div className="text-sm font-semibold text-slate-900">{recipient.displayName}</div>
                          <div className="text-xs text-slate-500">@{recipient.username}</div>
                        </div>
                      </div>
                      <button onClick={() => { setRecipient(null); setQuery(''); }} className="text-xs font-semibold text-slate-500 hover:text-slate-700">Change</button>
                    </div>
                  ) : (
                    <div className="relative">
                      <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                      <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search a member to send to…"
                        className="w-full rounded-xl border border-slate-300 py-2.5 pl-9 pr-4 text-sm outline-none focus:ring-2 focus:ring-rose-600 focus:border-transparent" />
                      {results.length > 0 && (
                        <div className="absolute z-20 mt-2 w-full overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl max-h-60 overflow-y-auto">
                          {results.map((r) => (
                            <button key={r.id} onClick={() => { setRecipient(r); setResults([]); setQuery(r.displayName); }}
                              className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm hover:bg-slate-50">
                              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-400"><UserRound className="h-5 w-5" /></div>
                              <div className="min-w-0 flex-1">
                                <div className="font-semibold text-slate-800 truncate">{r.displayName}</div>
                                <div className="text-xs text-slate-400 truncate">@{r.username}</div>
                              </div>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">Personal note (optional)</label>
                  <textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={4} maxLength={200} placeholder="Write a heartfelt message..."
                    className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-rose-600 focus:border-transparent resize-none" />
                  <div className="mt-1 text-right text-xs text-slate-400">{message.length}/200</div>
                </div>

                <button onClick={doSend} disabled={busy || !recipient}
                  className="w-full rounded-xl bg-primary py-3 text-sm font-semibold text-white transition hover:bg-primary/90 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2">
                  {busy ? (<><Loader2 className="h-4 w-4 animate-spin" /> Sending gift...</>) : (<><Send className="h-4 w-4" /> Send Road Card · ₣{fmtMoney(sendCard.denomination)}</>)}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {sentSuccess &&
        createPortal(
          <div className="fixed inset-0 z-[9999] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto" onClick={() => { setSentSuccess(false); setSentInfo(null); }}>
            <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-8 text-center relative border border-slate-200/80 animate-in fade-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto my-auto" onClick={(e) => e.stopPropagation()}>
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50">
                <CheckCircle2 className="h-8 w-8 text-emerald-600" />
              </div>
              <h2 className="mt-4 text-xl font-extrabold text-slate-900">Card sent successfully!</h2>
              <p className="mt-2 text-sm text-slate-500">
                {sentInfo?.card?.title} was sent to {sentInfo?.recipient?.displayName}
              </p>
              <div className="mt-6 flex flex-col gap-2">
                <button onClick={() => { setSentSuccess(false); setTab('sent'); setSentInfo(null); }} className="w-full rounded-xl bg-primary py-2.5 text-sm font-semibold text-white hover:bg-primary/90">
                  View in Sent Gifts
                </button>
                <button onClick={() => { setSentSuccess(false); setSentInfo(null); }} className="w-full rounded-xl border border-slate-200 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">
                  Close
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {toast && (
        <div className={`fixed bottom-6 right-6 z-50 rounded-xl px-4 py-3 text-sm font-semibold text-white shadow-xl ${toast.kind === 'error' ? 'bg-red-600' : 'bg-slate-900'}`}>
          {toast.text}
        </div>
      )}
    </div>
  )
}

function TopUp({ onDone, onError }) {
  const [amount, setAmount] = useState(25000)
  const [busy, setBusy] = useState(false)
  const doTopUp = async () => {
    setBusy(true)
    // The catch is the point of this change: without it a rejected top-up (a
    // non-positive amount, a network drop, a PSP refusal) escaped as an
    // unhandled rejection. The button simply stopped spinning and the member
    // was never told the money had not been added — with every other action on
    // this page reporting its own failure, the silence read as a hang.
    try {
      await api.post('/rewards/wallet/topup', { amount })
      onDone?.()
    } catch (err) {
      onError?.(err.response?.data?.message || 'Top-up failed. Please try again.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="mt-4 flex gap-2">
      <input type="number" value={amount} min={1000} step={5000} onChange={(e) => setAmount(Number(e.target.value))}
        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-primary" />
      <button onClick={doTopUp} disabled={busy} className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-50">Top up</button>
    </div>
  )
}

function CardsTable({ rows, empty, badge, onAction, actionLabel, showDirection, caption }) {
  const fmtDate = (iso) => iso ? new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : '—'
  if (!rows.length) {
    return (
      <div className="flex flex-col items-center gap-2 rounded-2xl border border-slate-200 bg-white py-14 text-sm text-slate-400">
        <Inbox className="h-8 w-8" /> {empty}
      </div>
    )
  }
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <table className="w-full text-sm">
        <thead className="bg-slate-50 text-left text-xs font-semibold text-slate-500">
          <tr>
            <th className="px-4 py-3">Card</th>
            {showDirection && <th className="px-4 py-3">{caption}</th>}
            <th className="px-4 py-3">Value</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Date</th>
            <th className="px-4 py-3" />
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rows.map((r) => (
            <tr key={r.id} className="hover:bg-slate-50">
              <td className="px-4 py-3 font-semibold text-slate-800">{r.cardTitle}</td>
              {showDirection && <td className="px-4 py-3 text-slate-500">{r.direction}</td>}
              <td className="px-4 py-3 font-bold text-slate-900">₣{fmtMoney(r.amount)}</td>
              <td className="px-4 py-3"><span className={`rounded-full px-2 py-0.5 text-xs font-bold ring-1 ${badge[r.category] || 'bg-slate-50 ring-slate-200 text-slate-500'}`}>{r.status}</span></td>
              <td className="px-4 py-3 text-slate-400">{fmtDate(r.createdAt)}</td>
              <td className="px-4 py-3 text-right">
                {r.status === 'SENT' && onAction && (
                  <button onClick={() => onAction(r.id)} className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800">
                    {actionLabel}
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}