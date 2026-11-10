import { useTheme, themes } from '../theme/ThemeContext'
import Reveal from './motion/Reveal'
import BrandBackdrop from './motion/BrandBackdrop'

export default function AuthSplitLayout({ photo, headline, children }) {
  const { theme } = useTheme()
  const d = theme === themes.dark

  return (
    <div className="flex min-h-screen w-full max-w-full flex-col lg:h-screen lg:flex-row lg:overflow-hidden overflow-x-hidden">
      {/* Left photo panel — edge to edge */}
      <div className="relative hidden h-full w-full max-w-[48%] shrink-0 overflow-hidden lg:flex">
        <img src={photo} alt="" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-black/30" />
        {/* Warm brand wash tying the photo panel to the rest of the product */}
        <div
          className="pointer-events-none absolute inset-0 mix-blend-overlay"
          aria-hidden="true"
          style={{ background: 'radial-gradient(70% 60% at 20% 10%, rgba(217, 38, 56,0.55) 0%, rgba(217, 38, 56,0) 70%)' }}
        />
        <div className="absolute bottom-12 left-8 right-8 max-w-md">
          <Reveal dir="up" tone="soft">
            <h1 className="text-4xl font-extrabold leading-tight tracking-tight text-white">
              {headline}
            </h1>
          </Reveal>
        </div>
      </div>

      {/* Right panel — edge to edge */}
      <div
        className={`relative flex min-w-0 flex-1 flex-col justify-center overflow-x-hidden px-6 py-10 sm:px-10 lg:h-full lg:px-16 ${d ? 'bg-night-900' : 'bg-white'}`}
      >
        {/* Same road/globe language as the brand backdrop, at the quietest
            density so it never competes with the form. */}
        <BrandBackdrop theme={theme} density="subtle" />
        <div className="relative">
          <Reveal dir="up" tone="soft">
            {children}
          </Reveal>
        </div>
      </div>
    </div>
  )
}