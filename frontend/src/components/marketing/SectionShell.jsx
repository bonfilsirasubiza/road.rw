/* Section wrapper for the marketing sub-routes.
 *
 * The shared `landing/SectionShell` has a landing branch that wraps children in
 * `data-animate-stagger`, and that branch is live on the homepage — `DestinationsSection`,
 * `RoadEventsShowcase`, `HubStateCards`, `ConnectedPeopleSection` and `CityHubsShowcase`
 * all render through it. Editing it to serve these pages would change `/`.
 *
 * This is the page-specific replacement. Two differences from the shared branch,
 * both deliberate:
 *
 *  1. No outer `data-animate-stagger`. The reveal engine skips any `[data-animate]`
 *     that sits inside a stagger container, so wrapping the whole section would
 *     silently disable every per-element `data-animate` below it. Staggering is
 *     opted into per grid instead.
 *  2. `data-mk-page`, the page transition, on the section rather than on a
 *     wrapper div.
 *
 * Every other export is re-exported from the shared module unchanged, so
 * `InfoSections.jsx` imports one path and the heading, card, icon and gradient
 * primitives stay the single shared implementation. */

import {
  SectionEyebrow,
  SectionTitle,
  SectionSubtitle,
  SectionHeader,
  GradientText,
  Card,
  RoundIcon,
  useDark,
} from '../landing/SectionShell'

export {
  SectionEyebrow,
  SectionTitle,
  SectionSubtitle,
  SectionHeader,
  GradientText,
  Card,
  RoundIcon,
  useDark,
}

export default function SectionShell({ children, className = '' }) {
  return (
    <section className={`rnet-section ${className}`.trim()} data-mk-page>
      {children}
    </section>
  )
}