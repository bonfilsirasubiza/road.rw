import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, Sparkles } from 'lucide-react'

/** One shared IntersectionObserver for `[data-px-reveal]` inside the portal. */
export function usePortalReveal(deps = []) {
  const scopeRef = useRef(null)

  useEffect(() => {
    const root = scopeRef.current
    if (!root) return undefined

    const reduced =
      typeof window === 'undefined' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      !('IntersectionObserver' in window)
    const observed = new WeakSet()
    const observer = reduced
      ? null
      : new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              if (!entry.isIntersecting) return
              entry.target.classList.add('is-in')
              observer.unobserve(entry.target)
            })
          },
          { root: root.closest('[data-testid="portal-main"]') || null, rootMargin: '80px 0px', threshold: 0.08 },
        )

    const activate = (el) => {
      if (!el || observed.has(el)) return
      observed.add(el)
      if (observer) observer.observe(el)
      else el.classList.add('is-in')
    }

    root.querySelectorAll('[data-px-reveal]').forEach(activate)
    const mutations = new MutationObserver((records) => {
      records.forEach((record) => {
        record.addedNodes.forEach((node) => {
          if (node.nodeType !== 1) return
          if (node.matches('[data-px-reveal]')) activate(node)
          node.querySelectorAll('[data-px-reveal]').forEach(activate)
        })
      })
    })
    mutations.observe(root, { childList: true, subtree: true })

    return () => {
      observer?.disconnect()
      mutations.disconnect()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)

  return scopeRef
}

export function CurveDivider({ fill = '#ffffff', stroke = 'rgba(216,15,69,0.16)', flip = false }) {
  return (
    <svg
      className="px-curve"
      viewBox="0 0 1440 96"
      preserveAspectRatio="none"
      aria-hidden="true"
      style={flip ? { transform: 'rotate(180deg)' } : undefined}
    >
      <path d="M0,64 C340,4 1090,126 1440,46 L1440,96 L0,96 Z" fill={fill} />
      <path
        d="M0,64 C340,4 1090,126 1440,46"
        fill="none"
        stroke={stroke}
        strokeWidth="2"
      />
    </svg>
  )
}

/**
 * Signature portal page opening. Distinct from the marketing hero: compact,
 * editorial and built to sit inside the portal content card.
 */
export function PremiumPageHero({
  eyebrow,
  title,
  description,
  actions = [],
  chips = [],
  visual = null,
  tone = 'light',
  className = '',
  children,
}) {
  return (
    <section
      className={`px-hero ${tone === 'ink' ? 'px-hero--ink' : ''} ${className}`}
      data-px-reveal
    >
      <div className={visual ? 'px-hero-grid' : ''}>
        <div className="px-hero-copy">
          {eyebrow && <span className="px-eyebrow">{eyebrow}</span>}
          {title && <h1 className="px-title">{title}</h1>}
          {description && <p className="px-lead">{description}</p>}
          {chips.length > 0 && (
            <div className="px-chip-row">
              {chips.map((chip) => (
                <span className={`px-chip ${chip.accent ? 'px-chip--red' : ''}`} key={chip.label}>
                  {chip.icon || null}
                  {chip.label}
                </span>
              ))}
            </div>
          )}
          {actions.length > 0 && (
            <div className="px-actions">
              {actions.map((action) =>
                action.to ? (
                  <Link
                    key={action.label}
                    to={action.to}
                    className={`px-btn ${action.primary ? 'px-btn--red' : 'px-btn--ghost'}`}
                  >
                    {action.label}
                    <ArrowUpRight size={16} aria-hidden="true" />
                  </Link>
                ) : (
                  <button
                    key={action.label}
                    type="button"
                    onClick={action.onClick}
                    className={`px-btn ${action.primary ? 'px-btn--red' : 'px-btn--ghost'}`}
                  >
                    {action.label}
                    <ArrowUpRight size={16} aria-hidden="true" />
                  </button>
                ),
              )}
            </div>
          )}
          {children}
        </div>
        {visual && <div className="px-hero-visual">{visual}</div>}
      </div>
    </section>
  )
}

export function PremiumSection({
  kicker,
  title,
  description,
  action,
  className = '',
  children,
  reveal = 'up',
}) {
  return (
    <section className={`px-section ${className}`} data-px-reveal={reveal}>
      {(kicker || title || description || action) && (
        <div className="px-section-head">
          <div>
            {kicker && <p className="px-kicker">{kicker}</p>}
            {title && <h2 className="px-section-title">{title}</h2>}
            {description && <p className="px-section-desc">{description}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  )
}

export function PremiumEmptyState({ icon: Icon = Sparkles, title, description, action, className = '' }) {
  return (
    <div className={`px-empty ${className}`} data-px-reveal>
      <span className="px-empty-icon">
        <Icon size={26} strokeWidth={1.8} aria-hidden="true" />
      </span>
      {title && <h3>{title}</h3>}
      {description && <p>{description}</p>}
      {action && <div className="px-actions">{action}</div>}
    </div>
  )
}

export function PremiumStatGrid({ items = [], className = '' }) {
  if (!items.length) return null
  return (
    <div className={`grid grid-cols-2 lg:grid-cols-4 gap-3 ${className}`} data-px-reveal>
      {items.map((item, index) => (
        <div className="px-stat" key={`${item.label}-${index}`} style={{ '--px-delay': `${index * 70}ms` }}>
          <span className="px-stat-value">{item.value}</span>
          <span className="px-stat-label">{item.label}</span>
        </div>
      ))}
    </div>
  )
}

export function PremiumVisualCollage({ images = [], className = '', variant = '' }) {
  if (!images.length) return null
  return (
    <div className={`px-collage ${variant ? `px-collage--${variant}` : ''} ${className}`.trim()} aria-hidden="true">
      {images.slice(0, 3).map((src, index) => (
        <div className={`px-collage-card px-collage-card--${index + 1}`} key={src}>
          <img src={src} alt="" loading="lazy" />
        </div>
      ))}
      <span className="px-collage-glow" />
    </div>
  )
}
