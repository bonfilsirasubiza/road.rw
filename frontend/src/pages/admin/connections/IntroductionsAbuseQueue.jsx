import { useEffect, useState } from 'react'
import { AlertTriangle, RefreshCw, Shield, Search, Settings2 } from 'lucide-react'
import { getIntroAbuseQueue, listRateLimits, updateRateLimits } from '../../../api/admin'
import { useToast } from '../../../context/ToastContext'
import KpiCard from '../../../components/KpiCard'
import StatusBadge from '../../../components/StatusBadge'
import Avatar from '../../../components/Avatar'
import Skeleton from '../../../components/Skeleton'
import EmptyState from '../../../components/EmptyState'
import Drawer from '../../../components/Drawer'
import { formatDate } from '../../../lib/format'

export default function IntroductionsAbuseQueue() {
  const toast = useToast()
  const [loading, setLoading] = useState(true)
  const [queue, setQueue] = useState([])
  const [rateLimits, setRateLimits] = useState([])
  const [editTier, setEditTier] = useState(null)
  const [editValue, setEditValue] = useState('')
  const [saving, setSaving] = useState(false)

  const load = async () => {
    setLoading(true)
    try {
      const [qRes, rRes] = await Promise.all([getIntroAbuseQueue(), listRateLimits()])
      setQueue(qRes.data?.items || qRes.data || [])
      setRateLimits(rRes.data || [])
    } catch { toast.error('Failed to load abuse queue') }
    finally { setLoading(false) }
  }

  useEffect(() => { load() }, [])

  const saveRateLimit = async () => {
    if (!editTier || !editValue) return
    setSaving(true)
    try {
      await updateRateLimits({ tier: editTier, maxPerDay: parseInt(editValue) })
      toast.success(`Rate limit updated for ${editTier}`)
      setEditTier(null)
      const rRes = await listRateLimits()
      setRateLimits(rRes.data || [])
    } catch { toast.error('Failed to update rate limit') }
    finally { setSaving(false) }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Introductions Abuse Queue</h2>
          <p className="mt-0.5 text-sm text-slate-600">Monitor and manage introduction request abuse patterns</p>
        </div>
        <button onClick={load} className="btn-ghost self-start"><RefreshCw size={15} /> Refresh</button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard label="Flagged Users" value={queue.length} icon={AlertTriangle} iconTone="warning" footer={<p className="text-xs text-slate-500">Users with excessive intro requests</p>} />
        <KpiCard label="Rate Limit Tiers" value={rateLimits.length} icon={Settings2} iconTone="brand" footer={<p className="text-xs text-slate-500">Configured tiers</p>} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Abuse Queue */}
        <div className="lg:col-span-2 card overflow-hidden">
          <div className="px-5 py-4 border-b border-line">
            <h3 className="text-sm font-semibold text-slate-900">Abuse Queue</h3>
          </div>
          {loading ? <Skeleton rows={5} cols={4} /> : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-xs uppercase tracking-wide text-slate-500 border-b border-line">
                      <th className="px-4 py-3 font-medium">User</th>
                      <th className="px-4 py-3 font-medium">Requests Sent</th>
                      <th className="px-4 py-3 font-medium">Accepted</th>
                      <th className="px-4 py-3 font-medium">Declined</th>
                      <th className="px-4 py-3 font-medium">Last Request</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {queue.map((u) => (
                      <tr key={u.userId} className="hover:bg-ink-600/50 transition">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <Avatar name={u.userName} size="sm" />
                            <span className="text-slate-700">{u.userName || `User #${u.userId}`}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-slate-900 font-medium">{u.totalSent || 0}</td>
                        <td className="px-4 py-3 text-green-600">{u.accepted || 0}</td>
                        <td className="px-4 py-3 text-red-600">{u.declined || 0}</td>
                        <td className="px-4 py-3 text-xs text-slate-500">{formatDate(u.lastRequestAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {queue.length === 0 && <EmptyState title="No flagged users" description="No introduction abuse detected yet." />}
            </>
          )}
        </div>

        {/* Rate Limit Settings */}
        <div className="card">
          <div className="px-5 py-4 border-b border-line flex items-center gap-2">
            <Settings2 size={16} className="text-red-400" />
            <h3 className="text-sm font-semibold text-slate-900">Rate Limit Settings</h3>
          </div>
          <div className="p-5 space-y-3">
            {rateLimits.map((rl) => (
              <div key={rl.tier} className="flex items-center justify-between p-3 bg-ink-600 rounded-xl">
                <div>
                  <StatusBadge status={rl.tier?.toLowerCase()} />
                  <p className="text-xs text-slate-500 mt-1">{rl.maxPerDay} requests/day</p>
                </div>
                <button onClick={() => { setEditTier(rl.tier); setEditValue(String(rl.maxPerDay)) }}
                  className="text-xs text-primary hover:text-primary/80 transition">Edit</button>
              </div>
            ))}
          </div>
        </div>
      </div>

      <Drawer open={!!editTier} onClose={() => setEditTier(null)} title={`Edit Rate Limit — ${editTier}`} width="sm">
        <div className="space-y-4">
          <div>
            <label className="block text-xs text-slate-500 mb-1">Max introductions per day</label>
            <input type="number" value={editValue} onChange={(e) => setEditValue(e.target.value)} className="input-dark" />
          </div>
        </div>
        <div className="flex justify-end gap-3 mt-4">
          <button onClick={() => setEditTier(null)} className="btn-ghost">Cancel</button>
          <button onClick={saveRateLimit} disabled={saving} className="btn-primary">{saving ? 'Saving…' : 'Save'}</button>
        </div>
      </Drawer>
    </div>
  )
}
