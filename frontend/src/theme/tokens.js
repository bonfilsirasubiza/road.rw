// frontend/src/theme/tokens.js
// Central ROAD.rw design tokens.
//
// Palette rationale: muted crimson is the professional, trust-bearing
// network backbone; rose/crimson is the high-conversion accent for
// action/love/connection. A restrained red is the brand colour used across
// the product (bright "highlight" red is reserved for semantics:
// danger/error/destructive states only).
//
// Reference these tokens in Tailwind (tailwind.config.js) and components.
// Component code should prefer semantic names (brand, accent) over raw hex so
// the whole product speaks one visual language.

export const colors = {
  // Brand: crimson accent (#E11D2E). White / red / black only — no purple, no rose.
  brand: {
    50:  '#FEF5F6',
    100: '#FDECEE',
    200: '#FBD5D9',
    300: '#F6AEB5',
    400: '#EE7A86',
    500: '#E11D2E', // primary action surface (crimson)
    600: '#B71C2C', // slightly darker
    700: '#9A1522', // primary:hover
    800: '#7A1121', // primary:active
    900: '#4A0A10',
    950: '#2B060A'
  },
  // Accent: the same red — reserved for high-priority actions only.
  accent: {
    50:  '#FEF5F6',
    100: '#FDECEE',
    200: '#FBD5D9',
    300: '#F6AEB5',
    400: '#EE7A86',
    500: '#E11D2E', // accent action surface
    600: '#B71C2C', // accent:hover
    700: '#9A1522', // accent:active
    800: '#7A1121',
    900: '#4A0A10'
  },
  // Semantic (functional status only — never used as decorative brand colour)
  success: { 500: '#15803D', 100: '#DCFCE7' },
  warning: { 500: '#B45309', 100: '#FEF3C7' },
  error:   { 500: '#DC2626', 100: '#FEE2E2' },
  danger:  '#DC2626', // destructive actions / delete
  info:    { 500: '#B71C2C', 100: '#FDECEE' },

  // Neutral family — pure white canvas, black text, black-tint greys. No warm
  // or cool hue: every neutral is black at an opacity/grey step.
  background: { light: '#FFFFFF', dark: '#0A0A0A' },
  surface:    { light: '#FFFFFF', dark: '#151515' },
  surfaceMuted: { light: '#F5F5F5', dark: '#262626' },
  border:     { light: '#EBEBEB', dark: '#3D3D3D' },
  textPrimary: { light: '#000000', dark: '#FAFAFA' },
  textSecondary: { light: '#1F2937', dark: '#DCDCDC' },
  textMuted:  { light: '#374151', dark: '#BDBDBD' }
}

// ---- Type --------------------------------
export const typography = {
  pageTitle:   { size: '28px', weight: 700 },
  sectionTitle:{ size: '20px', weight: 600 },
  cardTitle:   { size: '16px', weight: 600 },
  body:        { size: '15px', weight: 400 },
  secondary:   { size: '14px', weight: 400 },
  label:       { size: '13px', weight: 500 },
  caption:     { size: '12px', weight: 400 }
}

// ---- Spacing / Room -----------------------
export const spacing = {
  xs: '4px', sm: '8px', md: '16px', lg: '24px', xl: '32px', '2xl': '48px'
}

// ---- Radius -------------------------------
export const radius = {
  control: '6px',   // small controls / inputs / buttons
  card:    '10px',  // cards, tables, panels
  dialog:  '14px',  // modals / dialogs
  large:   '18px'   // large containers / illustrations
}

// ---- Elevation (restrained) ---------------
export const shadows = {
  card:   '0 1px 2px rgba(10, 10, 10, 0.05), 0 6px 18px rgba(10, 10, 10, 0.05)',
  dialog: '0 10px 30px rgba(10, 10, 10, 0.16)',
  focus:  '0 0 0 3px rgba(217, 38, 56, 0.28)' // red focus ring (a11y)
}

export default { colors, typography, spacing, radius, shadows }

/* =========================================================
   PORTAL — 60/30/10 production hierarchy (additive system)
   This is a SEPARATE namespace layered on top of the legacy
   navy/gold brand. It never overwrites `brand`, `accent`,
   `primary`, or `night`; components may opt into it by using
   the `portal-*` semantic names wired in tailwind.config.js.
   ---------------------------------------------------------
60% BASE      warm ivory        #FDF7F5 light / #120B0E dark
    30% STRUCTURE warm espresso      #2E1D18 → #6B4337 (no cool grey)
    10% ACCENT    muted rose          #E11D2E (reserved: critical CTAs / likes)
    └  hover/press rose              #B71C2C → #9A1522
    SEMANTIC      success #10B981 · warning #F59E0B · error #EF4444
    ========================================================= */
export const portal = {
  // 60% — base canvas. White by default, near-black on dark.
  base: {
    DEFAULT: '#FFFFFF',       // white app background (light)
    dark: '#0A0A0A',          // absolute-dark canvas
    50: '#FFFFFF', 100: '#F5F5F5', 200: '#EBEBEB', 300: '#DCDCDC',
  },
  // Raised surfaces (cards, sheets, popovers).
  surface: {
    DEFAULT: '#FFFFFF',       // white card (light)
    dark: '#151515',          // raised surface on dark
    muted: '#F5F5F5',
    'muted-dark': '#262626',
  },
  // 30% — structure & text. Black and its grey tints only.
  structure: {
    DEFAULT: '#000000',       // rich black (headings / structure)
    700: '#111111',           // strong body text
    600: '#1F2937',           // body-on-surface (crisp charcoal)
    500: '#374151',           // secondary / muted body
    400: '#374151',           // captions / placeholders (dark charcoal)
    300: '#DCDCDC',           // borders, disabled
    200: '#EBEBEB',
  },
  line: {
    DEFAULT: 'rgba(10, 10, 10, 0.16)',
    soft: 'rgba(10, 10, 10, 0.08)',
    strong: 'rgba(10, 10, 10, 0.28)',
    dark: 'rgba(255, 255, 255, 0.14)',
  },
  // 10% — accent. The single red (#E11D2E), reserved exclusively for the few
  // high-priority actions that convert: primary CTAs, like buttons, active
  // nav underlines, progress rings, and urgent badges. `portal.rose` alias.
  accent: {
    DEFAULT: '#E11D2E',       // primary CTA / like surface
    50: '#FEF5F6',           // light red wash — active-state pill / badge tint
    100: '#FDECEE',           // soft alert tint
    200: '#FBD5D9',
    300: '#F6AEB5',
    400: '#EE7A86',
    500: '#E11D2E',
    600: '#B71C2C',           // hover / active press
    700: '#9A1522',           // pressed / deep text-on-tint
  },
  // 10% alias — the single red accent under its historical name so
  // `bg-portal-rose-*` class references keep resolving identically.
  rose: {
    DEFAULT: '#E11D2E',
    50: '#FEF5F6', 100: '#FDECEE', 200: '#FBD5D9', 300: '#F6AEB5',
    400: '#EE7A86', 500: '#E11D2E', 600: '#B71C2C', 700: '#9A1522',
  },
  // Semantic systems (classic tint-coded utilities).
  success: {
    DEFAULT: '#10B981',
    50: '#ECFDF5', 100: '#D1FAE5', 200: '#A7F3D0', 300: '#6EE7B7',
    400: '#34D399', 500: '#10B981', 600: '#059669', 700: '#047857',
  },
  warning: {
    DEFAULT: '#F59E0B',
    50: '#FFFBEB', 100: '#FEF3C7', 200: '#FDE68A', 300: '#FCD34D',
    400: '#FBBF24', 500: '#F59E0B', 600: '#D97706', 700: '#B45309',
  },
  error: {
    DEFAULT: '#EF4444',
    50: '#FEF2F2', 100: '#FEE2E2', 200: '#FECACA', 300: '#FCA5A5',
    400: '#F87171', 500: '#EF4444', 600: '#DC2626', 700: '#B91C1C',
  },
}

// ---- Portal elevation (layered warm Z-axis over #FDF7F5) ----
export const elevation = {
  sm: '0 1px 2px rgba(10, 10, 10, 0.04), 0 1px 3px rgba(10, 10, 10, 0.06)',
  md: '0 3px 10px rgba(10, 10, 10, 0.06), 0 8px 26px rgba(10, 10, 10, 0.08)',
  lg: '0 12px 32px rgba(10, 10, 10, 0.12), 0 24px 60px rgba(10, 10, 10, 0.10)',
}

// ---- Portal motion ----
export const ease = {
  portal: 'cubic-bezier(0.22, 1, 0.36, 1)',      // standard overshoot-free ease
  spring: 'cubic-bezier(0.34, 1.56, 0.64, 1)',   // tactile micro-interaction pop
}

export const portalDefaults = { portal, elevation, ease }