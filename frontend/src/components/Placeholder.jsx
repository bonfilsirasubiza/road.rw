export default function Placeholder({ title, desc, comingSoon = true }) {
  return (
    <div className="max-w-3xl mx-auto px-6 py-10 text-center">
      <div className="bg-white rounded-2xl shadow-xl p-10">
        <h2 className="text-2xl font-bold text-slate-900">{title}</h2>
        <p className="text-slate-500 mt-3 max-w-md mx-auto">{desc}</p>
        {comingSoon && (
          <span className="mt-6 inline-flex items-center gap-1.5 text-xs font-semibold text-brand-700 bg-brand-50 rounded-full px-3 py-1">
            <span className="h-2 w-2 rounded-full bg-brand-500" /> Coming soon
          </span>
        )}
      </div>
    </div>
  )
}