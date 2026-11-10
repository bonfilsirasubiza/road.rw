/**
 * Analytics shim for the Discover redesign.
 *
 * The redesign brief calls for lightweight event tracking at the main
 * conversion points (hero CTA, say-hello, join, activity view, upgrade,
 * milestones). No analytics vendor is wired into this build, so `track` is a
 * deliberate no-op: it accepts an event name and props, does nothing, and can
 * never throw. When a provider is added later it plugs in here alone — call
 * sites never change and no call site can break the page.
 */
export const TRACK_EVENTS = {
  heroCta: 'discover_hero_cta',
  sayHello: 'discover_say_hello',
  joinCommunity: 'discover_join_community',
  activityView: 'discover_activity_view',
  upgradeClick: 'discover_upgrade_click',
  milestone: 'discover_milestone',
}

export function track(eventName, props = {}) {
  // Intentionally inert. A real provider would receive (eventName, props) here.
  void eventName
  void props
  return undefined
}

export default track
