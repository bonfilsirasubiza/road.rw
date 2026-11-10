import { Construction } from 'lucide-react'

export default function ComingSoon({ title }) {
  return (
    <div className="card flex flex-col items-center justify-center px-6 py-20 text-center">
      <div className="h-14 w-14 rounded-2xl bg-brand-gradient-soft border border-line flex items-center justify-center text-accent mb-4">
        <Construction size={26} />
      </div>
      <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
      <p className="mt-1 text-sm text-slate-600 max-w-sm">
        This section is under construction and will be built in an upcoming step.
      </p>
    </div>
  )
}
