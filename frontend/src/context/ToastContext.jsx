import { createContext, useCallback, useContext, useState } from 'react'
import {
  CheckCircle2,
  AlertCircle,
  Info,
  X,
  Loader2,
} from 'lucide-react'
import { useDark } from '../components/landing/SectionShell'

const ToastContext = createContext(null)

let idCounter = 0

const ICONS = {
  success: CheckCircle2,
  error: AlertCircle,
  info: Info,
  loading: Loader2,
}

const COLORS = {
  success: {
    icon: 'text-emerald-500',
    ring: 'ring-emerald-500/30',
  },
  error: {
    icon: 'text-red-500',
    ring: 'ring-red-500/30',
  },
  info: {
    icon: 'text-primary',
    ring: 'ring-primary/30',
  },
  loading: {
    icon: 'text-primary',
    ring: 'ring-primary/30',
  },
}

export function ToastProvider({ children }) {
  const d = useDark()
  const [toasts, setToasts] = useState([])

  const dismiss = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const push = useCallback(
    (type, message, opts = {}) => {
      const id = ++idCounter
      const toast = {
        id,
        type,
        title: opts.title || null,
        message,
        duration: opts.duration ?? (type === 'loading' ? 0 : 4000),
      }
      setToasts((prev) => [...prev, toast])
      if (toast.duration) {
        setTimeout(() => dismiss(id), toast.duration)
      }
      return id
    },
    [dismiss]
  )

  const api = {
    success: (m, o) => push('success', m, o),
    error: (m, o) => push('error', m, o),
    info: (m, o) => push('info', m, o),
    loading: (m, o) => push('loading', m, o),
    dismiss,
  }

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="pointer-events-none fixed right-4 top-4 z-[100] flex w-[min(92vw,380px)] flex-col gap-3">
        {toasts.map((t) => {
          const Icon = ICONS[t.type]
          const colors = COLORS[t.type]
          return (
            <div
              key={t.id}
              className={`rd-toast pointer-events-auto flex items-start gap-3 rounded-2xl p-4 shadow-2xl ring-1 ring-inset ${
                d
                  ? 'border border-white/10 bg-night-800/95 backdrop-blur text-white'
                  : 'bg-white border border-slate-200 text-heading shadow-lg'
              } ${colors.ring}`}
              role="status"
            >
              <span className={`mt-0.5 shrink-0 ${colors.icon}`}>
                <Icon className={`h-5 w-5 ${t.type === 'loading' ? 'rd-spin' : ''}`} />
              </span>
              <div className="min-w-0 flex-1">
                {t.title && (
                  <p className="text-sm font-bold">{t.title}</p>
                )}
                <p className="text-sm leading-snug">{t.message}</p>
              </div>
              <button
                type="button"
                onClick={() => dismiss(t.id)}
                aria-label="Dismiss notification"
                className={`shrink-0 rounded-md p-1 transition hover:scale-110 ${
                  d ? 'text-[#9CA3AF] hover:text-white' : 'text-slate-400 hover:text-heading'
                }`}
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )
        })}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  return useContext(ToastContext)
}
