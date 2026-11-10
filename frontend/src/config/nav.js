import {
  LayoutDashboard,
  Users,
  UserRound,
  HeartHandshake,
  Sparkles,
  Briefcase,
  CalendarCheck,
  CreditCard,
  Star,
  BarChart3,
  ShieldAlert,
  Repeat,
FileText,
  Layout,
  PieChart,
  Settings,
  ShieldCheck,
  Building2,
  Fingerprint,
  SlidersHorizontal,
  Crosshair,
  Globe2,
  Lock,
  Bell,
  AlertTriangle,
  UsersRound,
  Tags,
  Gift,
  Handshake,
  Image,
  HelpCircle,
  Bot,
  Inbox,
  CalendarDays,
  ScrollText,
  Images
} from 'lucide-react'

export const ROLES = [
  'SUPER_ADMIN',
  'TRUST_SAFETY_MODERATOR',
  'CONTENT_MODERATOR',
  'FINANCE_ADMIN',
  'SUPPORT_AGENT',
  'ANALYST_READONLY'
]

export const ALL_ROLES = [...ROLES, 'USER']

export const ROLE_ROUTES = {
  dashboard: ALL_ROLES,
  users: ['SUPER_ADMIN', 'TRUST_SAFETY_MODERATOR', 'CONTENT_MODERATOR', 'SUPPORT_AGENT', 'ANALYST_READONLY'],
  profiles: ['SUPER_ADMIN', 'TRUST_SAFETY_MODERATOR', 'CONTENT_MODERATOR', 'SUPPORT_AGENT', 'ANALYST_READONLY'],
  connections: ['SUPER_ADMIN', 'TRUST_SAFETY_MODERATOR', 'ANALYST_READONLY'],
  'abuse-queue': ['SUPER_ADMIN', 'TRUST_SAFETY_MODERATOR', 'CONTENT_MODERATOR'],
  'match-weights': ['SUPER_ADMIN', 'TRUST_SAFETY_MODERATOR'],
  'spot-check': ['SUPER_ADMIN', 'TRUST_SAFETY_MODERATOR', 'ANALYST_READONLY'],
  discovery: ['SUPER_ADMIN', 'TRUST_SAFETY_MODERATOR', 'CONTENT_MODERATOR'],
  moments: ['SUPER_ADMIN', 'TRUST_SAFETY_MODERATOR', 'CONTENT_MODERATOR'],
  listings: ['SUPER_ADMIN', 'CONTENT_MODERATOR'],
  'listings-providers': ['SUPER_ADMIN', 'CONTENT_MODERATOR'],
  // Public partner applications are reviewed by SuperAdmin only, matching the
  // backend @PreAuthorize on /api/admin/partners.
  'partner-applications': ['SUPER_ADMIN'],
  'listings-categories': ['SUPER_ADMIN', 'CONTENT_MODERATOR'],
  bookings: ['SUPER_ADMIN', 'SUPPORT_AGENT', 'FINANCE_ADMIN'],
  payments: ['SUPER_ADMIN', 'FINANCE_ADMIN'],
  reviews: ['SUPER_ADMIN', 'CONTENT_MODERATOR', 'SUPPORT_AGENT'],
  reports: ALL_ROLES,
  safety: ['SUPER_ADMIN', 'TRUST_SAFETY_MODERATOR'],
  compliance: ['SUPER_ADMIN', 'TRUST_SAFETY_MODERATOR', 'CONTENT_MODERATOR'],
  organizations: ['SUPER_ADMIN', 'TRUST_SAFETY_MODERATOR', 'CONTENT_MODERATOR', 'SUPPORT_AGENT'],
  privacy: ['SUPER_ADMIN', 'TRUST_SAFETY_MODERATOR'],
  subscriptions: ['SUPER_ADMIN', 'FINANCE_ADMIN'],
  notifications: ['SUPER_ADMIN', 'FINANCE_ADMIN'],
  content: ['SUPER_ADMIN', 'CONTENT_MODERATOR'],
  // Platform-wide copy and branding, so SuperAdmin only �?" matches the backend's
  // @PreAuthorize on /api/admin/site-settings.
  'landing-content': ['SUPER_ADMIN'],
  'hero-slides': ['SUPER_ADMIN'],
  faqs: ['SUPER_ADMIN'],
  chatbot: ['SUPER_ADMIN'],
  'support-inbox': ['SUPER_ADMIN'],
  activities: ['SUPER_ADMIN'],
  'auth-images': ['SUPER_ADMIN'],
  'audit-log': ['SUPER_ADMIN'],
  analytics: ['SUPER_ADMIN', 'ANALYST_READONLY'],
  rewards: ['SUPER_ADMIN', 'FINANCE_ADMIN', 'ANALYST_READONLY'],
  'admin-users': ['SUPER_ADMIN'],
  settings: ['SUPER_ADMIN']
}

export const NAV_ITEMS = [
  { label: 'Dashboard', path: '/admin/dashboard', key: 'dashboard', icon: LayoutDashboard },
  { label: 'Users', path: '/admin/users', key: 'users', icon: Users },
  { label: 'Profiles', path: '/admin/profiles/media', key: 'profiles', icon: UserRound },
  { label: 'Chat', path: '/admin/connections', key: 'connections', icon: HeartHandshake },
  { label: 'Abuse Queue', path: '/admin/connections/abuse-queue', key: 'abuse-queue', icon: AlertTriangle },
  { label: 'Match Weights', path: '/admin/match-weights', key: 'match-weights', icon: SlidersHorizontal },
  { label: 'Spot Check', path: '/admin/spot-check', key: 'spot-check', icon: Crosshair },
  { label: 'Discovery & Search', path: '/admin/discovery', key: 'discovery', icon: Globe2 },
  { label: 'Moments', path: '/admin/moments', key: 'moments', icon: Sparkles },
  { label: 'Services & Listings', path: '/admin/listings', key: 'listings', icon: Briefcase },
  { label: 'Providers', path: '/admin/listings/providers', key: 'listings-providers', icon: UsersRound },
  { label: 'Categories & Policy', path: '/admin/listings/categories', key: 'listings-categories', icon: Tags },
  { label: 'Bookings', path: '/admin/bookings', key: 'bookings', icon: CalendarCheck },
  { label: 'Payments', path: '/admin/payments', key: 'payments', icon: CreditCard },
  { label: 'Reviews', path: '/admin/reviews', key: 'reviews', icon: Star },
  { label: 'Reports', path: '/admin/reports', key: 'reports', icon: BarChart3 },
  { label: 'Safety Center', path: '/admin/safety', key: 'safety', icon: ShieldAlert },
  { label: 'Compliance', path: '/admin/compliance', key: 'compliance', icon: Fingerprint },
  { label: 'Organizations', path: '/admin/organizations', key: 'organizations', icon: Building2 },
  { label: 'Privacy & Data', path: '/admin/privacy', key: 'privacy', icon: Lock },
  { label: 'Subscriptions', path: '/admin/subscriptions', key: 'subscriptions', icon: Repeat },
  { label: 'Notifications', path: '/admin/notifications', key: 'notifications', icon: Bell },
  { label: 'Content Management', path: '/admin/content', key: 'content', icon: FileText },
  { label: 'Landing Page', path: '/admin/landing-content', key: 'landing-content', icon: Layout },
  { label: 'Hero & Slides', path: '/admin/content/hero', key: 'hero-slides', icon: Image },
  { label: 'FAQs', path: '/admin/content/faqs', key: 'faqs', icon: HelpCircle },
  { label: 'Chatbot', path: '/admin/content/chatbot', key: 'chatbot', icon: Bot },
  { label: 'Auth Artwork', path: '/admin/profiles/auth-images', key: 'auth-images', icon: Images },
  { label: 'Support Inbox', path: '/admin/support/inbox', key: 'support-inbox', icon: Inbox },
  { label: 'Community Activities', path: '/admin/community/activities', key: 'activities', icon: CalendarDays },
  { label: 'Audit Log', path: '/admin/audit-log', key: 'audit-log', icon: ScrollText },
  { label: 'Analytics', path: '/admin/analytics', key: 'analytics', icon: PieChart },
  { label: 'Rewards', path: '/admin/rewards', key: 'rewards', icon: Gift },
  { label: 'Admin Users', path: '/admin/admin-users', key: 'admin-users', icon: ShieldCheck },
  { label: 'Settings', path: '/admin/settings', key: 'settings', icon: Settings }
]

export const NAV_GROUPS = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    icon: LayoutDashboard,
    children: [
      { key: 'dashboard', label: 'Overview', path: '/admin/dashboard', icon: LayoutDashboard }
    ]
  },
  {
    id: 'people',
    label: 'People',
    icon: Users,
    children: [
      { key: 'users', label: 'Users', path: '/admin/users', icon: Users },
      { key: 'organizations', label: 'Organizations', path: '/admin/organizations', icon: Building2 },
      { key: 'admin-users', label: 'Admin Users', path: '/admin/admin-users', icon: ShieldCheck }
    ]
  },
  {
    id: 'profiles',
    label: 'Profiles',
    icon: UserRound,
    children: [
      { key: 'profiles', label: 'Media Moderation', path: '/admin/profiles/media', icon: Sparkles },
      { key: 'profiles', label: 'Verifications', path: '/admin/profiles/verifications', icon: ShieldCheck },
      { key: 'auth-images', label: 'Auth Artwork', path: '/admin/profiles/auth-images', icon: Images }
    ]
  },
  {
    id: 'connections',
    label: 'Matching',
    icon: HeartHandshake,
    children: [
      { key: 'connections', label: 'Chat', path: '/admin/connections', icon: HeartHandshake },
      { key: 'abuse-queue', label: 'Abuse Queue', path: '/admin/connections/abuse-queue', icon: AlertTriangle },
      { key: 'match-weights', label: 'Match Weights', path: '/admin/match-weights', icon: SlidersHorizontal },
      { key: 'spot-check', label: 'Spot Check', path: '/admin/spot-check', icon: Crosshair }
    ]
  },
  {
    id: 'discovery',
    label: 'Discovery',
    icon: Globe2,
    children: [
      { key: 'discovery', label: 'Discovery & Search', path: '/admin/discovery', icon: Globe2 },
      { key: 'moments', label: 'Moments', path: '/admin/moments', icon: Sparkles }
    ]
  },
  {
    id: 'marketplace',
    label: 'Marketplace',
    icon: Briefcase,
    children: [
      { key: 'listings', label: 'Listings', path: '/admin/listings', icon: Briefcase },
      { key: 'listings-providers', label: 'Providers', path: '/admin/listings/providers', icon: UsersRound },
      { key: 'partner-applications', label: 'Partner Applications', path: '/admin/partners', icon: Handshake },
      { key: 'listings-categories', label: 'Categories & Policy', path: '/admin/listings/categories', icon: Tags },
      { key: 'bookings', label: 'Bookings', path: '/admin/bookings', icon: CalendarCheck },
      { key: 'reviews', label: 'Reviews', path: '/admin/reviews', icon: Star }
    ]
  },
  {
    id: 'finance',
    label: 'Finance',
    icon: CreditCard,
    children: [
      { key: 'payments', label: 'Payments', path: '/admin/payments', icon: CreditCard },
      { key: 'subscriptions', label: 'Subscriptions', path: '/admin/subscriptions', icon: Repeat }
    ]
  },
  {
    id: 'trust',
    label: 'Trust & Safety',
    icon: ShieldAlert,
    children: [
      { key: 'safety', label: 'Safety Center', path: '/admin/safety', icon: ShieldAlert },
      { key: 'compliance', label: 'Compliance', path: '/admin/compliance', icon: Fingerprint },
      { key: 'privacy', label: 'Privacy & Data', path: '/admin/privacy', icon: Lock }
    ]
  },
  {
    id: 'content',
    label: 'Content',
    icon: FileText,
    children: [
      { key: 'content', label: 'Content Management', path: '/admin/content', icon: FileText },
      // Landing page copy, branding and section visibility. The backend restricts
      // writes to SUPER_ADMIN, so the entry is gated to the same role.
      { key: 'landing-content', label: 'Landing Page', path: '/admin/landing-content', icon: Layout },
      { key: 'hero-slides', label: 'Hero & Slides', path: '/admin/content/hero', icon: Image },
      { key: 'faqs', label: 'FAQs', path: '/admin/content/faqs', icon: HelpCircle },
      { key: 'chatbot', label: 'Chatbot', path: '/admin/content/chatbot', icon: Bot },
      { key: 'support-inbox', label: 'Support Inbox', path: '/admin/support/inbox', icon: Inbox },
      { key: 'activities', label: 'Community Activities', path: '/admin/community/activities', icon: CalendarDays },
      { key: 'notifications', label: 'Notifications', path: '/admin/notifications', icon: Bell }
    ]
  },
  {
    id: 'insights',
    label: 'Insights',
    icon: PieChart,
    children: [
      { key: 'reports', label: 'Reports', path: '/admin/reports', icon: BarChart3 },
      { key: 'analytics', label: 'Analytics', path: '/admin/analytics', icon: PieChart }
    ]
  },
  {
    id: 'system',
    label: 'System',
    icon: Settings,
    children: [
      { key: 'settings', label: 'Settings', path: '/admin/settings', icon: Settings },
      { key: 'audit-log', label: 'Audit Log', path: '/admin/audit-log', icon: ScrollText }
    ]
  }
]

export function navItemsForRole(role) {
  const r = role || 'USER'
  return NAV_ITEMS.filter((item) => (ROLE_ROUTES[item.key] || []).includes(r))
}

export function navGroupsForRole(role) {
  const r = role || 'USER'
  return NAV_GROUPS.map((group) => ({
    ...group,
    children: group.children.filter((child) => (ROLE_ROUTES[child.key] || []).includes(r))
  })).filter((group) => group.children.length > 0)
}

export function findActiveGroup(pathname) {
  return NAV_GROUPS.find((group) =>
    group.children.some((child) => pathname === child.path || pathname.startsWith(child.path + '/'))
  )
}

export function canAccessRoute(role, pathname) {
  // Longest prefix wins so /admin/content/hero is checked as hero-slides, not
  // as the broader /admin/content route.
  const match = NAV_ITEMS
    .filter((item) => pathname === item.path || pathname.startsWith(item.path + '/'))
    .sort((a, b) => b.path.length - a.path.length)[0]
  if (!match) return true
  return (ROLE_ROUTES[match.key] || []).includes(role)
}
