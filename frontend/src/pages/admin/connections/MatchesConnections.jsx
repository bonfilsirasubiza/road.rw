import { useEffect, useState, useCallback } from 'react'
import {
  HeartHandshake,
  Mail,
  UserPlus,
  UserX,
  Hourglass,
  RefreshCw,
  Sparkles,
  GitBranch,
  Search,
  AlertTriangle,
  Shield,
  ExternalLink,
  X
} from 'lucide-react'
import { getMatchingStats, getRecentMatches, listComplaints,
         listIntroductions, listConnections, lookupConnection,
         getConnectionDisputes, resolveDispute,
         listBlocks, getBlockPatterns } from '../../../api/admin'
import { useToast } from '../../../context/ToastContext'
import KpiCard from '../../../components/KpiCard'
import DonutChart from '../../../components/DonutChart'
import StatusBadge from '../../../components/StatusBadge'
import Avatar from '../../../components/Avatar'
import Drawer from '../../../components/Drawer'
import Pagination from '../../../components/Pagination'
import Skeleton from '../../../components/Skeleton'
import EmptyState from '../../../components/EmptyState'
import { formatDate, titleCase } from '../../../lib/format'

const TABS = [
  { key: 'matches', label: 'Matches', icon: HeartHandshake },
  { key: 'introductions', label: 'Introductions', icon: Mail },
  { key: 'connections', label: 'Connections', icon: UserPlus },
  { key: 'blocks', label: 'Blocks', icon: UserX }
]

export default function MatchesConnections() {
  const [tab, setTab] = useState('matches')

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Matches &amp; Connections</h2>
          <p className="mt-0.5 text-sm text-slate-600">
            Overview of compatibility matching, introductions, and member connections
          </p>
        </div>
      </div>

      <div className="card p-1.5 flex flex-wrap gap-1">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition ${
              tab === t.key ? 'border-b-2 border-primary text-slate-600' : 'border-b-2 border-transparent text-slate-600 hover:text-slate-900 hover:bg-ink-600'
            }`}
          >
            <t.icon size={15} /> {t.label}
          </button>
        ))}
      </div>

      {tab === 'matches' && <MatchesTab />}
      {tab === 'introductions' && <IntroductionsTab />}
      {tab === 'connections' && <ConnectionsTab />}
      {tab === 'blocks' && <BlocksTab />}
    </div>
  )
}

/* ─── Matches Tab ─────────────────────────── */
function MatchesTab() {
  const toast = useToast()
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState(null)
  const [recent, setRecent] = useState([])
  const [complaints, setComplaints] = useState([])

  const load = async () => {
    setLoading(true)
    try {
      const [s, r, c] = await Promise.all([getMatchingStats(), getRecentMatches(), listComplaints()])
      setStats(s.data)
      setRecent(r.data || [])
      setComplaints(c.data || [])
    } catch { toast.error('Failed to load matching data') }
    finally { setLoading(false) }
  }

  useEffect(() => { load() }, [])

  const totalMatches = stats?.totalMatches ?? 0
  const avg = stats?.averageCompatibility ?? 0
  const distribution = stats?.distribution || []
  const donutData = distribution.map((d) => ({ label: d.label, value: d.count, color: d.color }))

  return (
    <div className="space-y-4">
      {loading ? (
        <Skeleton rows={5} cols={4} />
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            <KpiCard label="Total Matches" value={totalMatches.toLocaleString()} icon={HeartHandshake} iconTone="primary" footer={<p className="text-xs text-slate-500">All recorded compatibility results</p>} />
            <KpiCard label="Avg Compatibility" value={avg ? `${avg}%` : '—'} icon={Sparkles} iconTone="brand" footer={<p className="text-xs text-slate-500">Across all pairing records</p>} />
            <KpiCard label="Complaints" value={complaints.length} icon={AlertTriangle} iconTone="warning" footer={<p className="text-xs text-slate-500">Open match complaints</p>} />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="card p-5 lg:col-span-2">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold text-slate-900">Recent Matches</h3>
                <span className="text-xs text-slate-500">{recent.length} shown</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-xs uppercase tracking-wide text-slate-500">
                      <th className="pb-2 pr-3 font-medium">Pair</th>
                      <th className="pb-2 pr-3 font-medium">Compatibility</th>
                      <th className="pb-2 text-right font-medium">Created</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {recent.map((m) => (
                      <tr key={m.matchId}>
                        <td className="py-2.5 pr-3">
                          <div className="flex items-center gap-2">
                            <Avatar name={m.userADisplayName} size="sm" />
                            <span className="text-slate-700">{m.userADisplayName}</span>
                            <GitBranch size={14} className="text-slate-600" />
                            <Avatar name={m.userBDisplayName} size="sm" />
                            <span className="text-slate-700">{m.userBDisplayName}</span>
                          </div>
                        </td>
                        <td className="py-2.5 pr-3">
                          <div className="flex items-center gap-2">
                            <div className="h-2 w-16 rounded-full bg-ink-600 overflow-hidden">
                              <div className="h-full rounded-full" style={{ width: `${m.score}%`, background: m.score >= 70 ? '#22C55E' : m.score >= 50 ? '#E84A3D' : '#F59E0B' }} />
                            </div>
                            <span className="w-8 text-slate-900 tabular-nums">{m.score}</span>
                          </div>
                        </td>
                        <td className="py-2.5 text-right text-xs text-slate-500">{formatDate(m.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {recent.length === 0 && <EmptyState title="No matches yet" description="Matches will appear here once users start connecting." />}
            </div>
            <div className="card p-5 flex flex-col">
              <h3 className="text-sm font-semibold text-slate-900 mb-3">Compatibility Distribution</h3>
              {donutData.length > 0 ? (
                <div className="flex items-center gap-5">
                  <DonutChart data={donutData} size={150} thickness={20} centerValue={totalMatches.toLocaleString()} centerLabel="matches" />
                  <div className="flex-1 space-y-2">
                    {distribution.map((d) => (
                      <div key={d.label} className="flex items-center gap-2 text-sm">
                        <span className="h-2.5 w-2.5 rounded-full" style={{ background: d.color }} />
                        <span className="text-slate-600 flex-1">{d.label}</span>
                        <span className="text-slate-900 tabular-nums">{d.count}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="flex-1 flex items-center justify-center text-sm text-slate-500">No data yet</div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  )
}

/* ─── Introductions Tab ───────────────────── */
function IntroductionsTab() {
  const toast = useToast()
  const [loading, setLoading] = useState(true)
  const [items, setItems] = useState([])
  const [page, setPage] = useState(0)
  const [total, setTotal] = useState(0)
  const [statusFilter, setStatusFilter] = useState('')
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState(null)
  const size = 15

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const params = { page, size }
      if (statusFilter) params.status = statusFilter
      if (search) params.search = search
      const res = await listIntroductions(params)
      setItems(res.data?.content || [])
      setTotal(res.data?.totalElements || 0)
    } catch { toast.error('Failed to load introductions') }
    finally { setLoading(false) }
  }, [page, statusFilter, search])

  useEffect(() => { load() }, [load])

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
          <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(0) }}
            placeholder="Search by user name or message…" className="input-dark pl-9" />
        </div>
        <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(0) }}
          className="input-dark w-auto min-w-[140px]">
          <option value="">All Statuses</option>
          <option value="SENT">Sent</option>
          <option value="ACCEPTED">Accepted</option>
          <option value="MAYBE_LATER">Maybe Later</option>
          <option value="DECLINED">Declined</option>
        </select>
      </div>

      {loading ? <Skeleton rows={6} cols={5} /> : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wide text-slate-500 border-b border-line">
                  <th className="px-4 py-3 font-medium">From</th>
                  <th className="px-4 py-3 font-medium">To</th>
                  <th className="px-4 py-3 font-medium">Message</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium text-right">Sent</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {items.map((r) => (
                  <tr key={r.id} onClick={() => setSelected(r)} className="cursor-pointer hover:bg-ink-600/50 transition">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <Avatar name={r.fromUserName} size="sm" />
                        <span className="text-slate-700">{r.fromUserName || `User #${r.fromUserId}`}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <Avatar name={r.toUserName} size="sm" />
                        <span className="text-slate-700">{r.toUserName || `User #${r.toUserId}`}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-600 max-w-[280px] truncate">{r.message || '—'}</td>
                    <td className="px-4 py-3"><StatusBadge status={r.status?.toLowerCase()} /></td>
                    <td className="px-4 py-3 text-right text-xs text-slate-500">{formatDate(r.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {items.length === 0 && <EmptyState title="No introductions found" description="Introduction requests between users will appear here." />}
          <div className="px-4 py-3 border-t border-line">
            <Pagination page={page} size={size} totalElements={total} onPageChange={setPage} />
          </div>
        </div>
      )}

      <Drawer open={!!selected} onClose={() => setSelected(null)} title="Introduction Request" width="lg">
        {selected && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="card p-4">
                <p className="text-xs text-slate-500 mb-1">From</p>
                <div className="flex items-center gap-2">
                  <Avatar name={selected.fromUserName} />
                  <div>
                    <p className="text-slate-900 text-sm font-medium">{selected.fromUserName || `User #${selected.fromUserId}`}</p>
                    <p className="text-xs text-slate-500">ID: {selected.fromUserId}</p>
                  </div>
                </div>
              </div>
              <div className="card p-4">
                <p className="text-xs text-slate-500 mb-1">To</p>
                <div className="flex items-center gap-2">
                  <Avatar name={selected.toUserName} />
                  <div>
                    <p className="text-slate-900 text-sm font-medium">{selected.toUserName || `User #${selected.toUserId}`}</p>
                    <p className="text-xs text-slate-500">ID: {selected.toUserId}</p>
                  </div>
                </div>
              </div>
            </div>
            <div className="card p-4">
              <p className="text-xs text-slate-500 mb-1">Message</p>
              <p className="text-sm text-slate-700 leading-relaxed">{selected.message || 'No message'}</p>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div className="card p-3 text-center"><p className="text-xs text-slate-500">Status</p><div className="mt-1"><StatusBadge status={selected.status?.toLowerCase()} /></div></div>
              <div className="card p-3 text-center"><p className="text-xs text-slate-500">Sent</p><p className="mt-1 text-sm text-slate-900">{formatDate(selected.createdAt)}</p></div>
              <div className="card p-3 text-center"><p className="text-xs text-slate-500">Responded</p><p className="mt-1 text-sm text-slate-900">{formatDate(selected.respondedAt)}</p></div>
            </div>
          </div>
        )}
      </Drawer>
    </div>
  )
}

/* ─── Connections Tab ─────────────────────── */
function ConnectionsTab() {
  const toast = useToast()
  const [loading, setLoading] = useState(true)
  const [items, setItems] = useState([])
  const [page, setPage] = useState(0)
  const [total, setTotal] = useState(0)
  const [statusFilter, setStatusFilter] = useState('')
  const [search, setSearch] = useState('')
  const [lookupCode, setLookupCode] = useState('')
  const [lookupResult, setLookupResult] = useState(null)
  const [lookupLoading, setLookupLoading] = useState(false)
  const [disputeDrawer, setDisputeDrawer] = useState(null)
  const [disputes, setDisputes] = useState([])
  const [resolveNotes, setResolveNotes] = useState('')
  const size = 15

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const params = { page, size }
      if (statusFilter) params.status = statusFilter
      if (search) params.search = search
      const res = await listConnections(params)
      setItems(res.data?.content || [])
      setTotal(res.data?.totalElements || 0)
    } catch { toast.error('Failed to load connections') }
    finally { setLoading(false) }
  }, [page, statusFilter, search])

  useEffect(() => { load() }, [load])

  const doLookup = async () => {
    if (!lookupCode.trim()) return
    setLookupLoading(true)
    try {
      const res = await lookupConnection(lookupCode.trim())
      setLookupResult(res.data)
      if (!res.data) toast.info('No connection found with that code')
    } catch { toast.error('Lookup failed') }
    finally { setLookupLoading(false) }
  }

  const openDisputes = async (conn) => {
    setDisputeDrawer(conn)
    try {
      const res = await getConnectionDisputes(conn.id)
      setDisputes(res.data || [])
    } catch { toast.error('Failed to load disputes') }
  }

  const doResolve = async (disputeId) => {
    try {
      await resolveDispute(disputeDrawer.id, disputeId, { resolutionNotes: resolveNotes })
      toast.success('Dispute resolved')
      setResolveNotes('')
      const res = await getConnectionDisputes(disputeDrawer.id)
      setDisputes(res.data || [])
    } catch { toast.error('Failed to resolve dispute') }
  }

  return (
    <div className="space-y-4">
      {/* Connection ID Lookup */}
      <div className="card p-4">
        <h3 className="text-sm font-semibold text-slate-900 mb-3">Connection ID Lookup</h3>
        <div className="flex gap-3">
          <input value={lookupCode} onChange={(e) => setLookupCode(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && doLookup()}
            placeholder='e.g. RD-2026-8F24' className="input-dark max-w-xs font-mono" />
          <button onClick={doLookup} disabled={lookupLoading} className="btn-primary">
            {lookupLoading ? 'Searching…' : 'Look Up'}
          </button>
        </div>
        {lookupResult && (
          <div className="mt-3 card bg-ink-600 p-3">
            <div className="flex items-center gap-3">
              <span className="font-mono text-primary text-sm bg-primary/10 px-2 py-0.5 rounded-md border border-primary/20">{lookupResult.connectionCode}</span>
              <StatusBadge status={lookupResult.status?.toLowerCase()} />
              <span className="text-xs text-slate-500">Created {formatDate(lookupResult.createdAt)}</span>
            </div>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
          <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(0) }}
            placeholder="Search connections…" className="input-dark pl-9" />
        </div>
        <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(0) }}
          className="input-dark w-auto min-w-[140px]">
          <option value="">All Statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="CLOSED">Closed</option>
        </select>
      </div>

      {loading ? <Skeleton rows={6} cols={5} /> : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wide text-slate-500 border-b border-line">
                  <th className="px-4 py-3 font-medium">Connection ID</th>
                  <th className="px-4 py-3 font-medium">Users</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Created</th>
                  <th className="px-4 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {items.map((c) => (
                  <tr key={c.id} className="hover:bg-ink-600/50 transition">
                    <td className="px-4 py-3">
                      <span className="font-mono text-primary text-xs bg-primary/10 px-2 py-0.5 rounded-md border border-primary/20">{c.connectionCode}</span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2 text-slate-700">
                        <span>{c.userAName || `#${c.userAId}`}</span>
                        <span className="text-slate-600">↔</span>
                        <span>{c.userBName || `#${c.userBId}`}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3"><StatusBadge status={c.status?.toLowerCase()} /></td>
                    <td className="px-4 py-3 text-xs text-slate-500">{formatDate(c.createdAt)}</td>
                    <td className="px-4 py-3 text-right">
                      {c.hasOpenDispute && (
                        <button onClick={() => openDisputes(c)} className="inline-flex items-center gap-1 text-xs text-amber-600 hover:text-amber-600 transition">
                          <AlertTriangle size={14} /> Dispute
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {items.length === 0 && <EmptyState title="No connections found" description="Accepted introduction pairs will appear here as connections." />}
          <div className="px-4 py-3 border-t border-line">
            <Pagination page={page} size={size} totalElements={total} onPageChange={setPage} />
          </div>
        </div>
      )}

      <Drawer open={!!disputeDrawer} onClose={() => { setDisputeDrawer(null); setDisputes([]); setResolveNotes('') }}
        title={`Disputes — ${disputeDrawer?.connectionCode || ''}`} width="lg">
        <div className="space-y-4">
          {disputes.length === 0 ? (
            <EmptyState title="No disputes" description="No open disputes for this connection." />
          ) : disputes.map((d) => (
            <div key={d.id} className="card p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-500">Dispute #{d.id}</span>
                  <StatusBadge status={d.status?.toLowerCase()} />
                </div>
                <span className="text-xs text-slate-500">{formatDate(d.createdAt)}</span>
              </div>
              <p className="text-sm text-slate-700">{d.description}</p>
              {d.resolutionNotes && <p className="text-xs text-green-600">Resolved: {d.resolutionNotes}</p>}
              {d.status === 'OPEN' && (
                <div className="flex gap-2">
                  <input value={resolveNotes} onChange={(e) => setResolveNotes(e.target.value)}
                    placeholder="Resolution notes…" className="input-dark flex-1" />
                  <button onClick={() => doResolve(d.id)} className="btn-primary text-xs">Resolve</button>
                </div>
              )}
            </div>
          ))}
        </div>
      </Drawer>
    </div>
  )
}

/* ─── Blocks Tab ──────────────────────────── */
function BlocksTab() {
  const toast = useToast()
  const [loading, setLoading] = useState(true)
  const [blocks, setBlocks] = useState([])
  const [patterns, setPatterns] = useState([])
  const [userIdFilter, setUserIdFilter] = useState('')

  const load = async () => {
    setLoading(true)
    try {
      const params = userIdFilter ? { userId: userIdFilter } : {}
      const [bRes, pRes] = await Promise.all([listBlocks(params), getBlockPatterns()])
      setBlocks(bRes.data || [])
      setPatterns(pRes.data || [])
    } catch { toast.error('Failed to load blocks') }
    finally { setLoading(false) }
  }

  useEffect(() => { load() }, [userIdFilter])

  return (
    <div className="space-y-4">
      <div className="card border border-amber-500/20 bg-amber-500/5 p-3">
        <div className="flex items-center gap-2">
          <Shield size={16} className="text-amber-600" />
          <p className="text-sm text-amber-600 font-medium">Admin/investigation view only — never shown to users.</p>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <input value={userIdFilter} onChange={(e) => setUserIdFilter(e.target.value)} placeholder="Filter by User ID…"
          className="input-dark max-w-[200px]" />
        <button onClick={load} className="btn-ghost"><RefreshCw size={15} /> Refresh</button>
      </div>

      {loading ? <Skeleton rows={5} cols={4} /> : (
        <>
          <div className="card overflow-hidden">
            <div className="px-4 py-3 border-b border-line">
              <h3 className="text-sm font-semibold text-slate-900">Block Relationships</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs uppercase tracking-wide text-slate-500 border-b border-line">
                    <th className="px-4 py-3 font-medium">Blocker</th>
                    <th className="px-4 py-3 font-medium">Blocked</th>
                    <th className="px-4 py-3 font-medium text-right">Created</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {blocks.map((b) => (
                    <tr key={b.id} className="hover:bg-ink-600/50 transition">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <Avatar name={b.blockerName} size="sm" />
                          <span className="text-slate-700">{b.blockerName || `User #${b.blockerUserId}`}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <Avatar name={b.blockedName} size="sm" />
                          <span className="text-slate-700">{b.blockedName || `User #${b.blockedUserId}`}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right text-xs text-slate-500">{formatDate(b.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {blocks.length === 0 && <EmptyState title="No blocks found" description="Block relationships will appear here." />}
          </div>

          {patterns.length > 0 && (
            <div className="card overflow-hidden">
              <div className="px-4 py-3 border-b border-line">
                <h3 className="text-sm font-semibold text-slate-900">Flagged Patterns — Mutual Blocks</h3>
              </div>
              <div className="divide-y divide-line">
                {patterns.map((p, i) => (
                  <div key={i} className="px-4 py-3 flex items-center gap-3">
                    <AlertTriangle size={16} className="text-amber-600 shrink-0" />
                    <div>
                      <p className="text-sm text-slate-900">{p.userAName || `User #${p.userAId}`} ↔ {p.userBName || `User #${p.userBId}`}</p>
                      <p className="text-xs text-slate-500">Mutual block detected — both users blocked each other.</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
