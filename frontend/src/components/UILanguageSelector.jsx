import { useTranslation } from 'react-i18next'
import { Globe, Check } from 'lucide-react'

const LANGUAGES = [
  { code: 'en', name: 'English', nativeName: 'English', flag: '🇺🇸' },
  { code: 'fr', name: 'French', nativeName: 'Français', flag: '🇫🇷' },
  { code: 'rw', name: 'Kinyarwanda', nativeName: 'Ikinyarwanda', flag: '🇷🇼' },
]

export default function UILanguageSelector() {
  const { i18n } = useTranslation()
  const currentLang = i18n.language
  const current = LANGUAGES.find(l => l.code === currentLang) || LANGUAGES[0]

  const changeLanguage = (code) => {
    i18n.changeLanguage(code)
  }

  return (
    <div className="relative">
      <button
        onClick={() => changeLanguage(currentLang === 'en' ? 'fr' : currentLang === 'fr' ? 'rw' : 'en')}
        className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-primary"
        aria-label={`Current language: ${current.nativeName}`}
      >
        <Globe className="h-4 w-4 text-primary" />
        <span>{current.flag} {current.nativeName}</span>
      </button>
      <div className="absolute right-0 mt-1 w-40 rounded-xl border border-slate-200 bg-white shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all" role="menu">
        {LANGUAGES.map((lang) => (
          <button
            key={lang.code}
            onClick={() => changeLanguage(lang.code)}
            className={`w-full flex items-center gap-2 px-3 py-2 text-sm ${currentLang === lang.code ? 'bg-primary/5 text-primary' : 'text-slate-700 hover:bg-slate-50'}`}
            role="menuitem"
            aria-selected={currentLang === lang.code}
          >
            <span>{lang.flag}</span>
            <span className="flex-1">{lang.nativeName}</span>
            {currentLang === lang.code && <Check className="h-4 w-4 text-primary" />}
          </button>
        ))}
      </div>
    </div>
  )
}