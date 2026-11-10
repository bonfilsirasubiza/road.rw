export default function Skeleton({ className = '', variant = 'block' }) {
  const shape = variant === 'circle' ? 'rounded-full' : variant === 'text' ? 'rounded-full' : 'rounded-portal-control'
  return (
    <div
      aria-hidden="true"
      className={`bg-gradient-to-r from-slate-100 via-slate-200/70 to-slate-100 bg-[length:200%_100%] animate-skeleton ${shape} ${className}`}
    />
  )
}
