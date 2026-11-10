import { useProviderTheme } from '../../components/provider/ProviderUI'

export default function OrgPlaceholder({ title, blurb }) {
  const t = useProviderTheme()
  return (
    <div className="space-y-4">
      <h1 className={`text-2xl font-bold ${t.d ? 'text-white' : 'text-slate-900'}`}>{title}</h1>
      <div className={`rounded-2xl border border-dashed p-10 text-center text-sm ${t.d ? 'border-white/10 bg-white/5 text-slate-400' : 'border-slate-300 bg-white text-slate-500'}`}>
        {blurb}
      </div>
    </div>
  )
}
