import { useLocation } from 'react-router-dom'
import Reveal from './Reveal'

/**
 * Animated route outlet for the portal shells.
 *
 * Every authenticated page renders through here, so wiring this into the
 * member/provider/organisation/admin layouts gives all of them the same
 * entrance behaviour without touching 80 page files.
 *
 * `key={pathname}` is deliberate: without it the wrapper survives navigation,
 * keeps its `is-in` class, and the next page appears with no motion at all.
 * Keying on the path remounts the wrapper per route, so arriving on a new page
 * always replays the reveal — including when the browser Back button is used,
 * which `Outlet` alone would not treat as a new render.
 *
 * Uses `Reveal` (not `RevealGroup`): the wrapper has exactly one child — the
 * page root — so a stagger would add nothing, and a single fade-and-rise lets
 * the page's own internal layout read clearly.
 */
export default function PortalOutlet({ children }) {
  const { pathname } = useLocation()
  return (
    <Reveal key={pathname} dir="up" tone="soft" className="flex flex-1 flex-col">
      {children}
    </Reveal>
  )
}