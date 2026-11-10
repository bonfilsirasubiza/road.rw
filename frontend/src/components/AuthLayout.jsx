import { Link } from 'react-router-dom'
import { useTheme } from '../theme/ThemeContext'
import Reveal from './motion/Reveal'
import BrandBackdrop from './motion/BrandBackdrop'

export default function AuthLayout({ title, subtitle, children }) {
  const { theme } = useTheme()

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-gradient-to-br from-slate-100 via-white to-red-50 p-6">
      <BrandBackdrop theme={theme} density="subtle" />
      <div className="relative w-full max-w-md">
        <Reveal dir="up" className="mb-8 text-center">
          <Link to="/" className="text-3xl font-extrabold tracking-tight text-heading">
            ROAD<span className="text-primary">.rw</span>
          </Link>
          <p className="mt-2 text-lg font-semibold text-slate-600">{title}</p>
          {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
        </Reveal>
        <Reveal dir="up" delay={110}>
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">{children}</div>
        </Reveal>
      </div>
    </div>
  )
}