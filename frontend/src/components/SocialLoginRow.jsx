import { useTheme, themes } from '../theme/ThemeContext'

const PROVIDERS = [
  {
    name: 'Google',
    icon: (
      <path d="M21.35 11.1H12v2.8h5.31a6.3 6.3 0 0 1-2.72 4.13v3.42h4.4C21.94 19.1 23.05 15.4 23.05 11.6Z" />
    ),
    icon2: (
      <path d="M12 23a11 11 0 0 0 9.32-16.55h-18.6A9.95 9.95 0 0 0 2 12a11 11 0 0 0 10 11Z" />
    )
  },
  {
    name: 'Facebook',
    icon: (
      <path d="M13.5 21v-7h2.3l.45-3.1H13.5V8.7c0-.9.4-1.7 1.75-1.7h1.2V4.3S15.1 4 14 4c-2.4 0-4 1.46-4 4.1v2.6H8v3.1h2v7h3.5z" />
    )
  },
  {
    name: 'Apple',
    icon: (
      <path d="M16.37 12.89c-.03-2.17 1.78-3.21 1.86-3.26-1.02-1.48-2.6-1.68-3.16-1.7-1.33-.14-2.62.79-3.3.79-.68 0-1.72-.77-2.82-.75-1.45.02-2.79.84-3.53 2.14-1.51 2.6-.38 6.45 1.07 8.56.72 1.04 1.57 2.2 2.68 2.15 1.08-.04 1.49-.7 2.79-.7 1.3 0 1.67.7 2.81.68 1.16-.02 1.9-1.05 2.62-2.09.82-1.2 1.16-2.37 1.18-2.43-.03-.01-2.27-.87-2.3-3.45zM14 5.4c.59-.7.99-1.7.88-2.68-.85.03-1.88.56-2.49 1.28-.54.63-1.02 1.65-.9 2.63.95.07 1.92-.48 2.51-1.23z" />
    )
  }
]

export default function SocialLoginRow() {
  const { theme } = useTheme()
  const d = theme === themes.dark

  return (
    <div className="mt-6 flex items-center justify-center gap-3">
      {PROVIDERS.map((p) => (
        <a
          key={p.name}
          href="#"
          title={p.name}
          className={`flex h-12 w-12 items-center justify-center rounded-full transition ${
            d
              ? 'border border-slate-300 text-slate-600 hover:border-slate-400 hover:bg-slate-50'
              : 'border border-slate-300 text-slate-600 hover:border-slate-400 hover:bg-slate-50'
          }`}
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-label={p.name}>
            {p.icon2 ? <>{p.icon2}{p.icon}</> : p.icon}
          </svg>
        </a>
      ))}
    </div>
  )
}
