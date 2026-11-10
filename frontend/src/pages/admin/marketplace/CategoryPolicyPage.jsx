import { useEffect, useState } from 'react'
import { Tag, RefreshCw, Plus, Trash2, Shield } from 'lucide-react'
import { listServiceCategories,
         listProhibitedKeywords, createProhibitedKeyword, deleteProhibitedKeyword } from '../../../api/admin'
import { useToast } from '../../../context/ToastContext'
import Skeleton from '../../../components/Skeleton'
import EmptyState from '../../../components/EmptyState'
import ConfirmModal from '../../../components/ConfirmModal'

export default function CategoryPolicyPage() {
  const toast = useToast()
  const [loading, setLoading] = useState(true)
  const [categories, setCategories] = useState([])
  const [keywords, setKeywords] = useState([])
  const [newKeyword, setNewKeyword] = useState('')
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [saving, setSaving] = useState(false)

  const load = async () => {
    setLoading(true)
    try {
      const [cRes, kRes] = await Promise.all([listServiceCategories(), listProhibitedKeywords()])
      setCategories(cRes.data || [])
      setKeywords(kRes.data || [])
    } catch { toast.error('Failed to load categories/keywords') }
    finally { setLoading(false) }
  }

  useEffect(() => { load() }, [])

  const addKeyword = async () => {
    if (!newKeyword.trim()) return
    setSaving(true)
    try { await createProhibitedKeyword({ keyword: newKeyword.trim() }); setNewKeyword(''); toast.success('Keyword added'); load() }
    catch { toast.error('Failed to add keyword') }
    finally { setSaving(false) }
  }

  const doDeleteKeyword = async () => {
    if (!deleteTarget) return
    try { await deleteProhibitedKeyword(deleteTarget.id); setDeleteTarget(null); toast.success('Keyword removed'); load() }
    catch { toast.error('Failed to remove') }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Categories &amp; Policy</h2>
          <p className="mt-0.5 text-sm text-slate-600">View service categories and manage prohibited keywords for compliance</p>
        </div>
        <button onClick={load} className="btn-ghost self-start"><RefreshCw size={15} /> Refresh</button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Categories — fixed taxonomy, read-only */}
        <div className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-line flex items-center gap-2">
            <Tag size={16} className="text-primary" />
            <h3 className="text-sm font-semibold text-slate-900">Service Categories</h3>
          </div>
          <div className="p-4">
            {loading ? <Skeleton rows={4} cols={2} /> : categories.length === 0 ? (
              <EmptyState title="No categories" description="Service categories will appear here." />
            ) : (
              <div className="flex flex-wrap gap-2">
                {categories.map((c) => (
                  <span key={c} className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-ink-600 px-3 py-1.5 text-sm text-slate-900">
                    <Tag size={13} className="text-primary" />
                    {c}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Prohibited Keywords */}
        <div className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-line flex items-center gap-2">
            <Shield size={16} className="text-amber-600" />
            <h3 className="text-sm font-semibold text-slate-900">Prohibited Keywords</h3>
          </div>
          <div className="p-4">
            <div className="flex gap-2 mb-4">
              <input value={newKeyword} onChange={(e) => setNewKeyword(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addKeyword()}
                placeholder="New prohibited keyword…" className="input-dark flex-1" />
              <button onClick={addKeyword} disabled={saving || !newKeyword.trim()} className="btn-primary"><Plus size={15} /> Add</button>
            </div>
            {loading ? <Skeleton rows={4} cols={2} /> : keywords.length === 0 ? (
              <EmptyState title="No keywords" description="Add prohibited keywords above for compliance flagging." />
            ) : (
              <div className="space-y-2">
                {keywords.map((kw) => (
                  <div key={kw.id} className="flex items-center justify-between p-3 bg-ink-600 rounded-xl">
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-slate-900">{kw.keyword}</span>
                      <span className={`text-xs px-1.5 py-0.5 rounded ${kw.active ? 'bg-red-500/10 text-red-600' : 'bg-slate-500/10 text-slate-600'}`}>
                        {kw.active ? 'Active' : 'Inactive'}
                      </span>
                    </div>
                    <button onClick={() => setDeleteTarget(kw)}
                      className="p-1 text-slate-600 hover:text-red-600 transition"><Trash2 size={14} /></button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <ConfirmModal open={!!deleteTarget} onClose={() => setDeleteTarget(null)}
        onConfirm={doDeleteKeyword} title="Delete Keyword"
        description={`Delete "${deleteTarget?.keyword}"? This cannot be undone.`}
        confirmLabel="Delete" danger />
    </div>
  )
}
