// frontend/src/theme/designSystem.js
//
// ROAD.rw — global design system (single source of truth).
//
// This file is the canonical palette + typography + motion definition for the
// whole product. It is intentionally framework-free so it can be consumed by
// Tailwind (tailwind.config.js), by raw CSS custom properties (index.css) and
// by component code.
//
// ── PALETTE RULE ────────────────────────────────────────────────────────────
// The ONLY brand colours are white, red and black. Every neutral is a tint of
// black (an opacity step or a near-black grey). No purple, violet, indigo,
// fuchsia, teal, or any other decorative hue is permitted on a surface.
//
// Red is an ACCENT: buttons, active states, icons, highlights, small badges.
// It is never a full-page background and never the global canvas.
//
// `scripts/check-colors.mjs` fails the build if a forbidden hue reappears.
// ────────────────────────────────────────────────────────────────────────────

export const palette = {
  white: '#FFFFFF',
  // Primary red — the single accent. `hover` is darker, `active` darker still.
  red: {
    DEFAULT: '#E11D2E',
    hover: '#B71C2C',
    active: '#9A1522',
    // Light tints of the red, for chips / soft washes. Kept as red tints so no
    // second hue is ever introduced for "soft" states.
    tint: '#FDECEE',
    tintStrong: '#FBD5D9',
    tintFaint: '#FEF5F6',
  },
  // Black and its neutral tint ramp (all are black at an opacity / grey step).
  black: {
    DEFAULT: '#000000',
  },
  neutral: {
    50: '#FAFAFA',
    100: '#F5F5F5',
    200: '#EBEBEB',
    300: '#DCDCDC',
    400: '#374151', // muted / secondary text
    500: '#374151', // muted / secondary text
    600: '#1F2937', // body text
    700: '#111111', // strong body text
    800: '#000000', // headings
    900: '#000000',
    950: '#000000',
  },
}

// ── Typography ──────────────────────────────────────────────────────────────
// ONE unified font family for the entire app (Playfair Display serif). Every
// alias points at the same stack so no element can fall back to a second
// typeface.
const PLAYFAIR = ['"Playfair Display"', 'Georgia', '"Times New Roman"', 'serif']
export const fonts = {
  display: PLAYFAIR,
  sans: PLAYFAIR,
  hand: PLAYFAIR,
  mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'Consolas', 'monospace'],
}

// Type scale tokens. Sizes in rem; weights and line-heights pair with each step.
export const typeScale = {
  display: { size: '3.5rem', weight: 600, lineHeight: '1.05', family: 'display' },
  h1: { size: '2.5rem', weight: 600, lineHeight: '1.1', family: 'display' },
  h2: { size: '2rem', weight: 600, lineHeight: '1.15', family: 'display' },
  h3: { size: '1.5rem', weight: 600, lineHeight: '1.25', family: 'display' },
  h4: { size: '1.25rem', weight: 700, lineHeight: '1.3', family: 'sans' },
  body: { size: '1rem', weight: 400, lineHeight: '1.6', family: 'sans' },
  bodyStrong: { size: '1rem', weight: 600, lineHeight: '1.6', family: 'sans' },
  caption: { size: '0.8125rem', weight: 500, lineHeight: '1.45', family: 'sans' },
  hand: { size: '1.5rem', weight: 500, lineHeight: '1.2', family: 'hand' },
}

// ── Motion ──────────────────────────────────────────────────────────────────
// Only `transform` and `opacity` are animated. Everything is `once: true` by
// default and `prefers-reduced-motion` collapses transforms to opacity only.
export const motion = {
  ease: 'cubic-bezier(0.22, 1, 0.36, 1)',
  easeOut: 'cubic-bezier(0.16, 1, 0.3, 1)',
  spring: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
  duration: { fast: 220, base: 380, slow: 700 },
  variants: ['fade-up', 'fade-in', 'scale-in', 'slide-left', 'slide-right'],
}

export const spacingScale = {
  section: { y: '5rem', ySm: '3.5rem' }, // consistent landing section rhythm
  gutter: { x: '1.25rem', sm: '1.5rem', lg: '2.5rem' },
}

export default { palette, fonts, typeScale, motion, spacingScale }
