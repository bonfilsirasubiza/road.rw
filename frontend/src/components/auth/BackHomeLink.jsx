import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'

/**
 * Bottom-of-page escape hatch for the auth screens. Sits in AuthPageLayout's
 * footer slot so it is pinned to the bottom of the viewport and keeps a large
 * tap target in both themes.
 */
export default function BackHomeLink({ dark = false, className = '' }) {
  return (
    <Link
      to="/"
      className={`group flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border px-4 text-sm font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
        dark
          ? 'border-white/10 bg-white/5 text-white/80 hover:border-white/20 hover:bg-white/10 hover:text-white'
          : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300 hover:bg-slate-100 hover:text-heading'
      } ${className}`}
    >
      <ArrowLeft className="h-4 w-4 transition group-hover:-translate-x-0.5" aria-hidden="true" />
      Back to home
    </Link>
  )
}
