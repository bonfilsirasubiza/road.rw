import { useEffect, useState, useCallback } from 'react'
import {
  FileText,
  BookOpen,
  Image,
  Megaphone,
  HelpCircle,
  Plus,
  RefreshCw,
  Trash2,
  Edit3,
  Eye,
  CheckCircle,
  XCircle,
  Clock
} from 'lucide-react'
import {
  listContentPosts,
  createContentPost,
  updateContentPost,
  deleteContentPost,
  publishContentPost,
  unpublishContentPost
} from '../../../api/admin'
import { useToast } from '../../../context/ToastContext'
import DataTable from '../../../components/DataTable'
import StatusBadge from '../../../components/StatusBadge'
import Modal from '../../../components/Modal'
import ConfirmModal from '../../../components/ConfirmModal'
import Skeleton from '../../../components/Skeleton'
import EmptyState from '../../../components/EmptyState'
import Pagination from '../../../components/Pagination'
import { formatDateTime, titleCase } from '../../../lib/format'
import ContentControls from './ContentControls'

const SUBNAV = [
  { key: 'all', label: 'All', icon: FileText },
  { key: 'BLOG', label: 'Blog Posts', icon: BookOpen },
  { key: 'GUIDE', label: 'Guides', icon: BookOpen },
  { key: 'BANNER', label: 'Banners', icon: Image },
  { key: 'FAQ', label: 'FAQs', icon: HelpCircle },
  { key: 'ANNOUNCEMENT', label: 'Announcements', icon: Megaphone }
]

const EMPTY_FORM = { type: 'BLOG', title: '', body: '' }

export default function ContentManagementPage() {
  const toast = useToast()
  const [subNav, setSubNav] = useState('all')
  const [posts, setPosts] = useState([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(0)
  const [totalElements, setTotalElements] = useState(0)
  const size = 20

  const [editorOpen, setEditorOpen] = useState(false)
  const [editingPost, setEditingPost] = useState(null)
  const [form, setForm] = useState({ ...EMPTY_FORM })
  const [saving, setSaving] = useState(false)

  const [deleteConfirm, setDeleteConfirm] = useState(null)
  const [deleting, setDeleting] = useState(false)
  // Bumped after any write so ContentControls reloads; its ordering screen shows
  // hidden and draft posts too, which the paginated table above does not.
  const [loadTick, setLoadTick] = useState(0)

  const loadPosts = useCallback(async () => {
    setLoading(true)
    try {
      const params = { page, size }
      if (subNav !== 'all') params.type = subNav
      const r = await listContentPosts(params)
      setPosts(r.data.content || [])
      setTotalElements(r.data.totalElements || 0)
    } catch {
      toast.error('Failed to load content posts')
    } finally {
      setLoading(false)
    }
  }, [page, subNav, toast])

  useEffect(() => {
    loadPosts()
  }, [loadPosts])

  const openNewEditor = () => {
    setEditingPost(null)
    setForm({ ...EMPTY_FORM, type: subNav === 'all' ? 'BLOG' : subNav })
    setEditorOpen(true)
  }

  const openEditEditor = (post) => {
    setEditingPost(post)
    setForm({ type: post.type, title: post.title, body: post.body })
    setEditorOpen(true)
  }

  const handleSave = async () => {
    if (!form.title.trim() || !form.body.trim()) {
      toast.error('Title and body are required')
      return
    }
    setSaving(true)
    try {
      if (editingPost) {
        await updateContentPost(editingPost.id, form)
        toast.success('Content post updated')
      } else {
        await createContentPost(form)
        toast.success('Content post created')
      }
      setEditorOpen(false)
      loadPosts()
      setLoadTick((t) => t + 1)
    } catch {
      toast.error('Failed to save content post')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    setDeleting(true)
    try {
      await deleteContentPost(deleteConfirm.id)
      toast.success('Content post deleted')
      setDeleteConfirm(null)
      loadPosts()
      setLoadTick((t) => t + 1)
    } catch {
      toast.error('Failed to delete content post')
    } finally {
      setDeleting(false)
    }
  }

  const handlePublish = async (post) => {
    try {
      await publishContentPost(post.id)
      toast.success('Post published')
      loadPosts()
      setLoadTick((t) => t + 1)
    } catch {
      toast.error('Failed to publish')
    }
  }

  const handleUnpublish = async (post) => {
    try {
      await unpublishContentPost(post.id)
      toast.success('Post unpublished')
      loadPosts()
      setLoadTick((t) => t + 1)
    } catch {
      toast.error('Failed to unpublish')
    }
  }

  const typeIcon = (type) => {
    const icons = { BLOG: BookOpen, GUIDE: BookOpen, BANNER: Image, ANNOUNCEMENT: Megaphone, FAQ: HelpCircle }
    return icons[type] || FileText
  }

  const columns = [
    { key: 'title', header: 'Title', render: (r) => <span className="text-slate-900 font-medium truncate max-w-xs block">{r.title}</span> },
    {
      key: 'type',
      header: 'Type',
      render: (r) => {
        const Icon = typeIcon(r.type)
        return (
          <span className="inline-flex items-center gap-1.5 text-xs text-slate-700">
            <Icon size={13} className="text-accent" />
            {titleCase(r.type)}
          </span>
        )
      }
    },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status.toLowerCase()} dot /> },
    {
      key: 'authorAdminId',
      header: 'Author',
      render: (r) => <span className="text-slate-600 text-xs">Admin #{r.authorAdminId}</span>
    },
    {
      key: 'createdAt',
      header: 'Created',
      render: (r) => <span className="text-xs text-slate-600">{formatDateTime(r.createdAt)}</span>
    },
    {
      key: '_actions',
      header: 'Actions',
      align: 'right',
      render: (r) => (
        <div className="flex items-center gap-1 justify-end">
          {r.status === 'DRAFT' || r.status === 'PENDING_REVIEW' ? (
            <button
              onClick={(e) => { e.stopPropagation(); handlePublish(r) }}
              className="rounded-lg px-2 py-1 text-xs font-medium border border-success/30 text-green-700 hover:bg-success/10 transition"
              title="Publish"
            >
              <CheckCircle size={13} className="mr-1 inline" /> Publish
            </button>
          ) : (
            <button
              onClick={(e) => { e.stopPropagation(); handleUnpublish(r) }}
              className="rounded-lg px-2 py-1 text-xs font-medium border border-warning/30 text-amber-600 hover:bg-warning/10 transition"
              title="Unpublish"
            >
              <XCircle size={13} className="mr-1 inline" /> Unpublish
            </button>
          )}
          <button
            onClick={(e) => { e.stopPropagation(); openEditEditor(r) }}
            className="rounded-lg p-1.5 text-slate-500 hover:text-accent hover:bg-accent/10 transition"
            title="Edit"
          >
            <Edit3 size={14} />
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); setDeleteConfirm(r) }}
            className="rounded-lg p-1.5 text-slate-500 hover:text-danger hover:bg-danger/10 transition"
            title="Delete"
          >
            <Trash2 size={14} />
          </button>
        </div>
      )
    }
  ]

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Content Management</h2>
          <p className="mt-0.5 text-sm text-slate-600">Blog posts, guides, banners, FAQs, and announcements</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={loadPosts} className="btn-ghost">
            <RefreshCw size={15} /> Refresh
          </button>
          <button onClick={openNewEditor} className="btn-primary text-xs">
            <Plus size={14} /> New Post
          </button>
        </div>
      </div>

      {/* Sub-nav */}
      <div className="card p-1.5 flex flex-wrap gap-1">
        {SUBNAV.map((t) => (
          <button
            key={t.key}
            onClick={() => { setSubNav(t.key); setPage(0) }}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition ${
              subNav === t.key ? 'border-b-2 border-primary text-slate-600' : 'border-b-2 border-transparent text-slate-600 hover:text-slate-900 hover:bg-ink-600'
            }`}
          >
            <t.icon size={15} /> {t.label}
          </button>
        ))}
      </div>

      {/* Table */}
      {loading ? (
        <Skeleton rows={8} cols={6} />
      ) : posts.length === 0 ? (
        <EmptyState
          title="No content posts"
          description="Create your first content post to get started."
          icon={FileText}
          action={<button onClick={openNewEditor} className="btn-primary text-xs mt-3"><Plus size={14} /> New Post</button>}
        />
      ) : (
        <>
          <DataTable columns={columns} data={posts} onRowClick={openEditEditor} />
          <Pagination page={page} size={size} totalElements={totalElements} onPageChange={setPage} />
        </>
      )}

      {/* Ordering, hide/show, version history and the media library. Split from the
          paginated table above because those act on a whole type at a time, not on
          one row of the current page. */}
      <ContentControls refreshKey={loadTick} onChanged={loadPosts} />

      {/* Editor Modal */}
      <Modal
        open={editorOpen}
        onClose={saving ? undefined : () => setEditorOpen(false)}
        title={editingPost ? 'Edit Content Post' : 'New Content Post'}
        description="Create or edit a content post for the platform"
        size="lg"
        footer={
          <>
            <button onClick={() => setEditorOpen(false)} disabled={saving} className="btn-ghost">Cancel</button>
            <button onClick={handleSave} disabled={saving} className="btn-primary">
              {saving ? 'Saving…' : editingPost ? 'Update' : 'Create'}
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-slate-600">Type</span>
            <select
              value={form.type}
              onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))}
              className="input-dark"
            >
              {SUBNAV.filter((s) => s.key !== 'all').map((s) => (
                <option key={s.key} value={s.key}>{s.label}</option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-slate-600">Title</span>
            <input
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              placeholder="Enter post title..."
              className="input-dark"
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-slate-600">Body (HTML supported)</span>
            <textarea
              value={form.body}
              onChange={(e) => setForm((f) => ({ ...f, body: e.target.value }))}
              rows={14}
              placeholder="Write your content here..."
              className="input-dark resize-none"
            />
          </label>
        </div>
      </Modal>

      {/* Delete Confirm */}
      <ConfirmModal
        open={!!deleteConfirm}
        onClose={() => setDeleteConfirm(null)}
        onConfirm={handleDelete}
        loading={deleting}
        danger
        title="Delete Content Post"
        description={`Are you sure you want to delete "${deleteConfirm?.title || ''}"? This action cannot be undone.`}
        confirmLabel="Delete"
      />
    </div>
  )
}
