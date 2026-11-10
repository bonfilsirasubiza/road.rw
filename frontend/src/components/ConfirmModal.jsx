import Modal from './Modal'

export default function ConfirmModal({ open, onClose, onConfirm, title, description, confirmLabel = 'Confirm', danger = false, loading = false }) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      description={description}
      size="sm"
      hideClose={loading}
      footer={
        <>
          <button onClick={onClose} disabled={loading} className="btn-ghost">Cancel</button>
          <button
            onClick={onConfirm}
            disabled={loading}
            className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition disabled:opacity-50 ${
              danger
                ? 'bg-danger text-white hover:opacity-90'
                : 'bg-brand-gradient text-white hover:opacity-90'
            }`}
          >
            {loading ? 'Working…' : confirmLabel}
          </button>
        </>
      }
    />
  )
}
