import { createContext, useContext } from 'react'

export const themes = { dark: 'dark', sunrise: 'light' }

export const ThemeContext = createContext({
  theme: themes.sunrise,
  setTheme: () => {},
  toggle: () => {},
})

export function useTheme() {
  return useContext(ThemeContext)
}