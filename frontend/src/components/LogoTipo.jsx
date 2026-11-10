import { useTheme, themes } from '../theme/ThemeContext'
import RoadNetLogoSvg from './RoadNetLogoSvg'

const externalLogoUrl = typeof import.meta !== 'undefined' ? import.meta.env.VITE_LOGO_URL : undefined

export default function LogoTipo({ showTagline = false, taglineClassName = '', className = '', onDark }) {
  const { theme } = useTheme()
  const isDark = onDark !== undefined ? onDark : theme === themes.dark

  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      <div className={`flex h-11 w-11 items-center justify-center overflow-hidden rounded-lg shadow-sm ${
        isDark
          ? 'bg-night-800 border border-white/10'
          : 'bg-slate-100 border border-slate-200'
      }`}>
        {externalLogoUrl
          ? <img src={externalLogoUrl} alt="ROAD.rw logo" className="h-full w-full object-contain" />
          : <RoadNetLogoSvg className="h-full w-full" />}
      </div>
      <div className="flex flex-col leading-none">
        <span className={`flex items-center gap-1.5 text-xl font-extrabold tracking-tight ${isDark ? 'text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)]' : 'text-heading'}`}>
          <span className="h-2 w-2 rounded-full bg-accent-gradient" aria-hidden="true" />
          ROAD<span className="bg-accent-gradient bg-clip-text text-transparent">.rw</span>
        </span>
        {showTagline && (
          // Constrained width so the tagline always wraps to exactly two lines,
          // at every breakpoint, without a hard <br>.
          <span className={`mt-1 block max-w-[9rem] text-[10px] font-medium uppercase leading-[1.45] tracking-[0.16em] sm:max-w-[11rem] ${taglineClassName} ${isDark ? 'text-zinc-200' : 'text-mauve'}`}>
            Human Connection Beyond Borders
          </span>
        )}
      </div>
    </div>
  )
}
