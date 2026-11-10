export default function ComingSoon({ title }) {
  return (
    <div className="rounded-2xl bg-white border border-dashed border-slate-300 p-10 text-center">
      <h2 className="text-lg font-semibold text-slate-700">{title}</h2>
      <p className="text-sm text-slate-400 mt-2">This section is coming soon.</p>
    </div>
  )
}