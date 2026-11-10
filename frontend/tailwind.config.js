/** @type {import('tailwindcss').Config} */
import { colors, radius, shadows } from './src/theme/tokens.js'
import { portal, elevation, ease } from './src/theme/tokens.js'

export default {
  darkMode: ['class', '.rd-dark'],
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      // Additive breakpoint for the portal layout: below `rail` the contextual
      // right sidebar stacks under the main column instead of sitting beside it.
      screens: {
        rail: '1100px',
      },
      colors: {
        // Brand: red accent (#D92638) — the single brand colour.
        brand: colors.brand,
        // Accent: the same red.
        accent: colors.accent,
        // Rose alias points at the red family too, so any lingering `rose-*`
        // utility resolves to red rather than reintroducing a second hue.
        rose: colors.accent,
        // Semantic aliases kept so existing class names (text-primary,
        // border-primary-light, …) resolve to the red brand without churn.
        primary: '#D92638',
        'primary-light': '#EE7A86',
        'primary-dark': '#B71C2C',
        heading: '#000000',
        // Semantic red kept STRICTLY for destructive/error/danger states.
        danger: {
          DEFAULT: colors.danger,
          50: '#FEF5F6', 100: colors.error[100], 300: '#F6AEB5',
          400: '#EE7A86', 500: '#EF4444', 600: colors.error[500],
          700: '#B91C1C', 800: '#991B1B', 900: '#7F1D1D'
        },
        error: colors.error,
        success: colors.success,
        warning: colors.warning,
        info: colors.info,
        // Neutral family binding to existing 'ink' / 'line' usage so pages
        // that already use ink/line keep working without churn. These are
        // black-tint greys — no hue anywhere in the product.
        ink: {
          DEFAULT: '#F5F5F5', deep: '#FAFAFA', 600: '#EBEBEB',
          700: '#DCDCDC', 800: '#BDBDBD'
        },
        line: {
          DEFAULT: 'rgba(10, 10, 10, 0.16)',
          soft: 'rgba(10, 10, 10, 0.08)'
        },
        // Neutral ramp — black text hierarchy. Light steps stay for surfaces,
        // borders and disabled states; the text steps (400+) are dark so no
        // faded grey text remains anywhere. Dark surfaces are handled by the
        // `.rd-dark` overrides in src/index.css.
        slate: {
          50:  '#FAFAFA',
          100: '#F5F5F5',
          200: '#EBEBEB',
          300: '#DCDCDC',
          400: '#374151', // secondary / muted text (dark charcoal)
          500: '#374151', // secondary / muted text (dark charcoal)
          600: '#1F2937', // body text (crisp charcoal)
          700: '#111111', // strong body text
          800: '#000000', // headings
          900: '#000000', // headings
          950: '#000000', // headings
        },
        surface: {
          light: colors.surface.light,
          dark: colors.surface.dark
        },
        // 'night' is the neutral very-dark surface so existing bg-night-*
        // references resolve to near-black.
        night: {
          950: '#0A0A0A', 900: '#151515', 800: '#1F1F1F', 700: '#262626'
        },
        // ---- PORTAL 60/30/10 system (additive) --------------------------
        // Usage:  bg-portal-base        pages / app canvases (60%)
        //         text-portal-structure headings & structural text (30%)
        //         bg-portal-accent      primary CTAs / active states (10%)
        //         bg-portal-rose        high-priority notification badges
        //         bg-portal-success|warning|error  semantic status tints
        // Dark surfaces resolve with the dark: variant, e.g.
        //   bg-portal-base dark:bg-portal-base-dark
        portal: portal,
        // ---- SHELL (sidebar) black system --------------------------------
        // The individual-portal sidebar is a near-black panel, independent of
        // light/dark theme. Defined once here and referenced only by name.
        //   bg-shell-bg        panel background (near #0A0A0A)
        //   bg-shell-active    active item background (black tint)
        //   bg-shell-hover     hover wash
        //   text-shell-text    primary item text
        //   text-shell-muted   group labels / secondary
        //   border-shell-divider  hairlines
        shell: {
          bg: '#0A0A0A',
          active: '#262626',
          'active-hover': '#333333',
          hover: 'rgba(255, 255, 255, 0.07)',
          text: '#EBEBEB',
          muted: '#8A8A8A',
          divider: '#262626',
        },
      },
      fontFamily: {
        // ONE unified font family for the entire app: the elegant Playfair
        // Display serif. Every alias points at the same stack so no element can
        // fall back to a second typeface.
        sans: ['"Playfair Display"', 'Georgia', '"Times New Roman"', 'serif'],
        body: ['"Playfair Display"', 'Georgia', '"Times New Roman"', 'serif'],
        serif: ['"Playfair Display"', 'Georgia', '"Times New Roman"', 'serif'],
        display: ['"Playfair Display"', 'Georgia', '"Times New Roman"', 'serif'],
        hand: ['"Playfair Display"', 'Georgia', '"Times New Roman"', 'serif'],
        discover: ['"Playfair Display"', 'Georgia', '"Times New Roman"', 'serif'],
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'Consolas', '"Liberation Mono"', 'monospace']
      },
      backgroundImage: {
        // Red gradient accents (the only gradient allowed). Red gradient only
        // for destructive CTAs.
        'brand-gradient': 'linear-gradient(135deg, #D92638 0%, #B71C2C 100%)',
        'brand-gradient-soft': 'linear-gradient(135deg, rgba(217, 38, 56, 0.12) 0%, rgba(217, 38, 56, 0.12) 100%)',
        'accent-gradient': 'linear-gradient(135deg, #D92638 0%, #B71C2C 100%)',
        'destructive-gradient': 'linear-gradient(135deg, #EF4444 0%, #DC2626 100%)',
        // Red CTA surface for portal primary actions (10% accent).
        'portal-accent': 'linear-gradient(135deg, #D92638 0%, #B71C2C 100%)',
      },
      borderRadius: {
        control: radius.control,
        card: radius.card,
        dialog: radius.dialog,
        large: radius.large,
        // Portal geometry tokens: rounded-2xl cards, rounded-xl inners.
        'portal-card': '1rem',
        'portal-control': '0.75rem',
        'portal-btn': '0.625rem',
      },
      boxShadow: {
        card: shadows.card,
        dialog: shadows.dialog,
        focus: shadows.focus,
        // legacy key kept to avoid wholesale slot renames
        'primary-glow': '0 4px 14px 0 rgba(217, 38, 56, 0.20)',
        glow: '0 0 0 3px rgba(217, 38, 56, 0.25)',
        // Portal Z-axis layering over the white base canvas.
        'portal-sm': elevation.sm,
        'portal-md': elevation.md,
        'portal-lg': elevation.lg,
        // Focus ring for a11y against portal surfaces.
        'portal-focus': '0 0 0 3px rgba(217, 38, 56, 0.30)',
        'portal-focus-rose': '0 0 0 3px rgba(217, 38, 56, 0.30)',
        // Soft red glow — restrained accent for critical CTAs only.
        'portal-glow': '0 4px 12px rgba(217, 38, 56, 0.22)',
        'portal-glow-lg': '0 10px 24px rgba(217, 38, 56, 0.28)',
      },
      fontSize: {
        // Type-scale tokens shared by landing, auth, portals and profile.
        display: ['3.5rem', { lineHeight: '1.05', fontWeight: '600' }],
        caption: ['0.8125rem', { lineHeight: '1.45' }],
      },
      transitionTimingFunction: {
        portal: ease.portal,
        spring: ease.spring,
      },
      keyframes: {
        // Skeleton shimmer: sweep a soft sheen across a slate gradient.
        shimmer: {
          '0%': { backgroundPosition: '200% 0' },
          '100%': { backgroundPosition: '-200% 0' },
        },
      },
      animation: {
        skeleton: 'shimmer 1.6s linear infinite',
      },
    },
  },
  plugins: []
}