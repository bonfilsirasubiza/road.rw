import {
  Compass,
  Image,
  Heart,
  MessageCircle,
  Users,
  CalendarDays,
  Plane,
  CalendarCheck,
  ShoppingCart,
  User,
  SlidersHorizontal,
  ShieldCheck,
  Bell,
  Settings,
  Crown,
  Send,
  Ticket,
  HelpCircle,
  LayoutDashboard,
  Wallet,
  Sparkles,
  Flag,
  LifeBuoy,
  BookOpen,
  Layers,
  Brain,
} from 'lucide-react'

/**
 * Accordion navigation for the individual portal.
 *
 * One parent group is open at a time; every child is a real route. The parent's
 * own landing page is the first child so the parent row never needs a separate
 * destination. Secondary items (Settings, Help, Sign out) live in the bottom
 * user menu, not here.
 */
export function buildNavGroups() {
  return [
    {
      id: 'home',
      label: 'Home',
      Icon: LayoutDashboard,
      children: [
        // The member dashboard aggregates real profile, connection and
        // notification data; Discover > People stays a dedicated browse route.
        { to: '/dashboard', label: 'Dashboard', Icon: LayoutDashboard },
      ],
    },
    {
      id: 'discover',
      label: 'Discover',
      Icon: Compass,
      children: [
        { to: '/discover', label: 'People', Icon: Users },
        { to: '/moments', label: 'Stories', Icon: Image },
        { to: '/matches', label: 'Matches', Icon: Heart },
        { to: '/discover/advertisement', label: 'Advertisement', Icon: Flag },
      ],
    },
    {
      id: 'fantasy',
      label: 'Fantasy Centre',
      Icon: Sparkles,
      children: [
        { to: '/fantasy', label: 'Overview', Icon: Sparkles },
        { to: '/fantasy/profile', label: 'My fantasy profile', Icon: User },
        { to: '/fantasy/browse', label: 'Categories & ideas', Icon: Compass },
        { to: '/fantasy/saved', label: 'Saved ideas', Icon: Heart },
        { to: '/fantasy/journal', label: 'Journal', Icon: BookOpen },
        { to: '/fantasy/collections', label: 'Collections', Icon: Layers },
        { to: '/fantasy/planner', label: 'Planner', Icon: CalendarDays },
        { to: '/fantasy/matches', label: 'Matches', Icon: Heart },
        { to: '/fantasy/invitations', label: 'Invitations', Icon: Send },
        { to: '/fantasy/assistant', label: 'Assistant', Icon: Brain },
        { to: '/fantasy/safety', label: 'Safety', Icon: ShieldCheck },
      ],
    },
    {
      id: 'connection',
      label: 'Connection',
      Icon: MessageCircle,
      children: [
        { to: '/introduction', label: 'Introduction', Icon: Send },
        { to: '/connection', label: 'Message', Icon: MessageCircle, badge: 'chats' },
        { to: '/communities', label: 'Communities', Icon: Users },
      ],
    },
    {
      id: 'activities',
      label: 'Activities',
      Icon: CalendarDays,
      children: [
        { to: '/experiences', label: 'Browse', Icon: CalendarDays },
        { to: '/bookings', label: 'My bookings', Icon: CalendarCheck },
        { to: '/hubs', label: 'City Hubs', Icon: Compass },
        { to: '/events', label: 'Events', Icon: Ticket },
        { to: '/marketplace', label: 'Marketplace', Icon: ShoppingCart },
        { to: '/passport', label: 'Passport & travel', Icon: Plane },
      ],
    },
    {
      id: 'wallet-plans',
      label: 'Wallet & Plans',
      Icon: Wallet,
      children: [
        { to: '/wallets', label: 'Wallet / Balance', Icon: Wallet },
        { to: '/subscription', label: 'Subscription', Icon: Crown },
        { to: '/road-manager?tab=overview', label: 'Road Manager', Icon: ShieldCheck, requiresPlan: 'platinum' },
        { to: '/rewards', label: 'Rewards Overview', Icon: Sparkles },
        { to: '/rewards/cards', label: 'Cards', Icon: Send },
      ],
    },
    {
      id: 'account',
      label: 'Account',
      Icon: User,
      children: [
        { to: '/profile', label: 'Profile', Icon: User },
        { to: '/settings', label: 'Settings', Icon: Settings },
        { to: '/safety', label: 'Privacy & Security', Icon: ShieldCheck },
        { to: '/notifications', label: 'Notifications', Icon: Bell },
        { to: '/preferences', label: 'Preferences', Icon: SlidersHorizontal },
        { to: '/safety/crime-punishment', label: 'Safety Center', Icon: ShieldCheck },
      ],
    },
    {
      id: 'support',
      label: 'Support',
      Icon: LifeBuoy,
      children: [
        { to: '/safety/report', label: 'Report', Icon: Flag },
        { to: '/support/reports', label: 'My reports', Icon: Flag },
        { to: '/support/help', label: 'Help Center', Icon: HelpCircle },
      ],
    },
  ]
}

/** Bottom user-menu entries (secondary navigation). */
export const USER_MENU_ITEMS = [
  { to: '/settings', label: 'Settings', Icon: Settings },
  { to: '/safety', label: 'Help & Safety', Icon: HelpCircle },
]

/**
 * Single source of truth for the individual-portal sidebar.
 *
 * Routes are unchanged from the previous shell — only the labels, grouping and
 * icon set are reworked. Every entry here resolves to a route that already
 * exists, so no ComingSoon redirect is needed (see Step 2 report). Admin/
 * provider/organisation portals pass their own `navItems`/`sections` and are
 * unaffected.
 */
export function buildSections() {
  return [
    {
      label: 'Home',
      items: [
        { to: '/dashboard', label: 'Dashboard', desc: 'Your personal dashboard', Icon: LayoutDashboard },
      ],
    },
    {
      label: 'Discover',
      items: [
        { to: '/discover', label: 'People', desc: 'Find people & matches', Icon: Users },
        { to: '/moments', label: 'Stories', desc: 'Updates from the community', Icon: Image },
        { to: '/matches', label: 'Matches', desc: 'Requests sent & received', Icon: Heart },
        { to: '/discover/advertisement', label: 'Advertisement', desc: 'Create & manage ads', Icon: Flag },
      ],
    },
    {
      label: 'Fantasy Centre',
      items: [
        { to: '/fantasy', label: 'Overview', desc: 'Your fantasy dashboard', Icon: Sparkles },
        { to: '/fantasy/profile', label: 'My fantasy profile', desc: 'Interests, boundaries & visibility', Icon: User },
        { to: '/fantasy/browse', label: 'Categories & ideas', desc: 'Explore published fantasy ideas', Icon: Compass },
        { to: '/fantasy/saved', label: 'Saved ideas', desc: 'Ideas you bookmarked', Icon: Heart },
        { to: '/fantasy/journal', label: 'Journal', desc: 'Private reflections', Icon: BookOpen },
        { to: '/fantasy/collections', label: 'Collections', desc: 'Group ideas your way', Icon: Layers },
        { to: '/fantasy/planner', label: 'Planner', desc: 'Private plans & safety checks', Icon: CalendarDays },
        { to: '/fantasy/matches', label: 'Matches', desc: 'Explainable suggestions', Icon: Heart },
        { to: '/fantasy/invitations', label: 'Invitations', desc: 'Consent-first invitations', Icon: Send },
        { to: '/fantasy/assistant', label: 'Assistant', desc: 'Private rule-based guide', Icon: Brain },
        { to: '/fantasy/safety', label: 'Safety', desc: 'Checklist, boundaries & reporting', Icon: ShieldCheck },
      ],
    },
    {
      label: 'Connection',
      items: [
        { to: '/introduction', label: 'Introduction', desc: 'Send & receive intros', Icon: Send },
        { to: '/connection', label: 'Chats', desc: 'Chat, voice & video', Icon: MessageCircle },
        { to: '/communities', label: 'Communities', desc: 'View and join communities', Icon: Users },
      ],
    },
    {
      label: 'Activities',
      items: [
        { to: '/experiences', label: 'Browse', desc: 'Discover & book experiences', Icon: CalendarDays },
        { to: '/bookings', label: 'My bookings', desc: 'Your upcoming bookings', Icon: CalendarCheck },
        { to: '/hubs', label: 'City Hubs', desc: 'Local city experiences', Icon: Compass },
        { to: '/events', label: 'Events', desc: 'Upcoming events', Icon: Ticket },
        { to: '/marketplace', label: 'Marketplace', desc: 'Book with your wallet', Icon: ShoppingCart },
        { to: '/passport', label: 'Passport & travel', desc: 'Travel with the network', Icon: Plane },
      ],
    },
    {
      label: 'Wallet & Plans',
      items: [
        { to: '/wallets', label: 'Wallet / Balance', desc: 'Money & points', Icon: Wallet },
        { to: '/subscription', label: 'Subscription', desc: 'Daily & monthly plans', Icon: Crown },
        { to: '/road-manager', label: 'Road Manager', desc: 'Organize events & experiences', Icon: CalendarCheck, requiresPlan: 'platinum' },
        { to: '/rewards', label: 'Rewards Overview', desc: 'Points & status', Icon: Sparkles },
        { to: '/rewards/cards', label: 'Cards', desc: 'Send greeting cards', Icon: Send },
      ],
    },
    {
      label: 'Account',
      items: [
        { to: '/profile', label: 'My Profile', desc: 'Bio, photos & verification', Icon: User },
        { to: '/settings', label: 'Settings', desc: 'Account & app options', Icon: Settings },
        { to: '/safety', label: 'Privacy & Security', desc: 'Blocks & photo privacy', Icon: ShieldCheck },
        { to: '/notifications', label: 'Notifications', desc: 'Alerts & activity', Icon: Bell },
        { to: '/preferences', label: 'Preferences', desc: 'Match & interest settings', Icon: SlidersHorizontal },
        { to: '/safety/crime-punishment', label: 'Safety Center', desc: 'Community safety tips', Icon: ShieldCheck },
      ],
    },
    {
      label: 'Support',
      items: [
        { to: '/safety/report', label: 'Report', desc: 'Report a user or content', Icon: Flag },
        { to: '/support/reports', label: 'My reports', desc: 'Report status & history', Icon: Flag },
        { to: '/support/help', label: 'Help Center', desc: 'Guides & support', Icon: HelpCircle },
      ],
    },
  ]
}

/**
 * Curated interest suggestions for search. There is no public interests
 * taxonomy endpoint, so this list is static (a placeholder — see report).
 */
export const SEARCH_INTERESTS = [
  { label: 'Coffee meetups' },
  { label: 'Hiking' },
  { label: 'Live music' },
  { label: 'Photography' },
  { label: 'Travel' },
  { label: 'Food markets' },
  { label: 'Tech & startups' },
  { label: 'Art & museums' },
  { label: 'Sports & fitness' },
  { label: 'Language exchange' },
]

export default buildSections
