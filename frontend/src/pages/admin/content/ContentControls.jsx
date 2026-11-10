import { useCallback, useEffect, useState } from 'react'
import {
  ArrowDown,
  ArrowUp,
  EyeOff,
  Eye,
  History,
  Images,
  RotateCcw,
  Save,
  Trash2,
  GripVertical,
} from 'lucide-react'
import {
  listContentOrder,
  reorderContent,
  hideContentPost,
  showContentPost,
  listContentVersions,
  revertContentPost,
  listMediaAssets,
  deleteMediaAsset,
} from '../../../api/admin'
import { useToast } from '../../../context/ToastContext'
import Modal from '../../../components/Modal'
import EmptyState from '../../../components/EmptyState'

const TYPES = ['BLOG', 'GUIDE', 'BANNER', 'FAQ', 'ANNOUNCEMENT']

/**
 * Ordering, hide/show, version history and the media library.
 *
 * Order is edited locally and committed as one PUT of the full id list rather than
 * a sequence of pairwise moves. Sending the whole list makes the final result
 * independent of how the individual requests happen to land, which is the only
 * thing that keeps drag-reordering trustworthy.
 */
export default function ContentControls({ refreshKey = 0, onChanged }) {
  const toast = useToast()
  const [type, setType] = useState('BLOG')
  const [items, setItems] = useState([])
  const [draft, setDraft] = useState([])
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)

  const [historyFor, setHistoryFor] = useState(null)
  const [versions, setVersions] = useState([])
  const [versionsLoading, setVersionsLoading] = useState(false)
  const [reverting, setReverting] = useState(null)

  const [media, setMedia] = useState([])
  const [mediaLoading, setMediaLoading] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const r = await listContentOrder(type)
      const rows = Array.isArray(r.data) ? r.data : []
      setItems(rows)
      setDraft(rows)
    } catch {
      toast.error('Failed to load content order')
    } finally {
      setLoading(false)
    }
  }, [type, toast])

  useEffect(() => {
    load()
  }, [load, refreshKey])

  const loadMedia = useCallback(async () => {
    setMediaLoading(true)
    try {
      const r = await listMediaAssets()
      setMedia(Array.isArray(r.data) ? r.data : [])
    } catch {
      toast.error('Failed to load media library')
    } finally {
      setMediaLoading(false)
    }
  }, [toast])

  useEffect(() => {
    loadMedia()
  }, [loadMedia])

  const move = (index, delta) => {
    const target = index + delta
    if (target < 0 || target >= draft.length) return
    const next = [...draft]
    const [row] = next.splice(index, 1)
    next.splice(target, 0, row)
    setDraft(next)
  }

  const dirty = draft.map((d) => d.id).join(',') !== items.map((i) => i.id).join(',')

  const saveOrder = async () => {
    setSaving(true)
    try {
      await reorderContent(type, draft.map((d) => d.id))
      toast.success('Order saved')
      await load()
      onChanged?.()
    } catch {
      toast.error('Could not save the new order')
    } finally {
      setSaving(false)
    }
  }

  const toggleHidden = async (post) => {
    try {
      if (post.hidden) {
        await showContentPost(post.id)
        toast.success(`"${post.title}" is visible again`)
      } else {
        await hideContentPost(post.id)
        toast.success(`"${post.title}" hidden from the public site`)
      }
      await load()
      onChanged?.()
    } catch {
      toast.error('Could not change visibility')
    }
  }

  const openHistory = async (post) => {
    setHistoryFor(post)
    setVersionsLoading(true)
    setVersions([])
    try {
      const r = await listContentVersions(post.id)
      setVersions(Array.isArray(r.data) ? r.data : [])
    } catch {
      toast.error('Could not load version history')
    } finally {
      setVersionsLoading(false)
    }
  }

  const doRevert = async (version) => {
    setReverting(version.versionNo)
    try {
      await revertContentPost(historyFor.id, version.versionNo)
      toast.success(`Restored version ${version.versionNo}`)
      setHistoryFor(null)
      await load()
      onChanged?.()
    } catch {
      toast.error('Could not restore that version')
    } finally {
      setReverting(null)
    }
  }

  const removeAsset = async (asset) => {
    if (!window.confirm(`Remove "${asset.originalName}" from the library?`)) return
    try {
      await deleteMediaAsset(asset.id)
      toast.success('Asset removed')
      await loadMedia()
    } catch {
      toast.error('Could not remove that asset')
    }
  }

  return (
    <div className="space-y-6">
      <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200/70">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-sm font-extrabold uppercase tracking-wide text-slate-500">
            Order &amp; visibility
          </h3>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={type}
              onChange={(e) => setType(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold"
              aria-label="Content type"
            >
              {TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={saveOrder}
              disabled={!dirty || saving}
              className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3.5 py-1.5 text-xs font-semibold text-white disabled:opacity-40"
            >
              <Save className="h-3.5 w-3.5" aria-hidden="true" />
              {saving ? 'Saving…' : 'Save order'}
            </button>
          </div>
        </div>

        {loading ? (
          <p className="py-6 text-center text-sm text-slate-400">Loading…</p>
        ) : draft.length === 0 ? (
          <EmptyState
            title={`No ${type.toLowerCase()} content yet`}
            description="Create a post first, then order it here."
          />
        ) : (
          <ul className="divide-y divide-slate-100">
            {draft.map((post, index) => (
              <li key={post.id} className="flex items-center gap-3 py-2.5">
                <GripVertical className="h-4 w-4 shrink-0 text-slate-300" aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-slate-900">{post.title}</p>
                  <p className="text-[11px] text-slate-500">
                    #{index + 1} · {post.status}
                    {post.hidden ? ' · hidden' : ''}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => move(index, -1)}
                    disabled={index === 0}
                    aria-label={`Move "${post.title}" up`}
                    className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                  >
                    <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => move(index, 1)}
                    disabled={index === draft.length - 1}
                    aria-label={`Move "${post.title}" down`}
                    className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                  >
                    <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => openHistory(post)}
                    aria-label={`Version history for "${post.title}"`}
                    className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                  >
                    <History className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleHidden(post)}
                    aria-label={post.hidden ? `Show "${post.title}"` : `Hide "${post.title}"`}
                    className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                  >
                    {post.hidden ? (
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200/70">
        <h3 className="mb-4 flex items-center gap-2 text-sm font-extrabold uppercase tracking-wide text-slate-500">
          <Images className="h-4 w-4" aria-hidden="true" />
          Media library
        </h3>
        {mediaLoading ? (
          <p className="py-6 text-center text-sm text-slate-400">Loading…</p>
        ) : media.length === 0 ? (
          <EmptyState
            title="The library is empty"
            description="Uploaded images appear here for reuse across landing content."
          />
        ) : (
          <ul className="grid gap-3 sm:grid-cols-3">
            {media.map((asset) => (
              <li
                key={asset.id}
                className="flex items-center gap-3 rounded-xl border border-slate-200 p-2.5"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-slate-900">
                    {asset.originalName}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {Math.max(1, Math.round((asset.sizeBytes || 0) / 1024))} KB
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => removeAsset(asset)}
                  aria-label={`Remove ${asset.originalName}`}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <Modal
        open={Boolean(historyFor)}
        onClose={() => setHistoryFor(null)}
        title={historyFor ? `Version history — ${historyFor.title}` : 'Version history'}
        size="md"
      >
        {versionsLoading ? (
          <p className="py-6 text-center text-sm text-slate-400">Loading history…</p>
        ) : versions.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-400">
            No earlier versions yet. History appears after the first edit.
          </p>
        ) : (
          <ul className="space-y-2">
            {versions.map((v) => (
              <li
                key={v.id}
                className="flex items-start gap-3 rounded-xl border border-slate-200 p-3"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-slate-900">Version {v.versionNo}</p>
                  <p className="truncate text-xs text-slate-600">{v.title}</p>
                </div>
                <button
                  type="button"
                  onClick={() => doRevert(v)}
                  disabled={reverting === v.versionNo}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200 disabled:opacity-50"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  {reverting === v.versionNo ? 'Restoring…' : 'Restore'}
                </button>
              </li>
            ))}
          </ul>
        )}
      </Modal>
    </div>
  )
}