import RoadNetLogoSvg from './RoadNetLogoSvg'

// Optional external logo URL via Vite env: VITE_LOGO_URL (defaults to the brand mark)
const externalLogoUrl = typeof import.meta !== 'undefined' ? import.meta.env.VITE_LOGO_URL : undefined

export default function RoadNetLogo({
  size = 'md',
  withText = true,
  showSub = false,
  className = ''
}) {
  const box =
    size === 'lg'
      ? 'h-14 w-14 rounded-2xl'
      : size === 'sm'
      ? 'h-9 w-9 rounded-xl'
      : 'h-12 w-12 rounded-2xl'

  const mark = externalLogoUrl
    ? <img src={externalLogoUrl} alt="ROAD.rw logo" className="h-full w-full object-contain" />
    : <RoadNetLogoSvg className="h-full w-full" />

  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <div className={`${box} flex items-center justify-center overflow-hidden bg-white border border-slate-200 shadow-sm`}>
        {mark}
      </div>
      {withText && (
        <div className="leading-tight">
          <p className={`font-bold text-heading tracking-tight ${size === 'lg' ? 'text-xl' : 'text-lg'}`}>
            ROAD<span className="text-primary">.rw</span>
          </p>
          {showSub && <p className="text-xs text-slate-400 mt-0.5">Admin Portal</p>}
        </div>
      )}
    </div>
  )
}
