import { createContext, useContext } from 'react'

/**
 * True on the rose-light landing surface — every route `Landing` renders
 * (`/`, `/about`, `/how-it-works`, `/features`, `/safety-center`,
 * `/experiences`, `/community`).
 *
 * The marketing sections are all rendered by the same `LandingContent`
 * component, so their shared primitives need a way to know which surface they
 * are drawing on. A context keeps that knowledge in one place instead of
 * threading a `landing` prop through every section — and, unlike a DOM
 * `closest()` probe, it is correct on the very first render, which matters
 * because these components switch which reveal wrapper they use.
 */
export const LandingMotionContext = createContext(false)

export function useIsLandingHome() {
  return useContext(LandingMotionContext)
}

export function LandingMotionProvider({ value, children }) {
  return <LandingMotionContext.Provider value={value}>{children}</LandingMotionContext.Provider>
}