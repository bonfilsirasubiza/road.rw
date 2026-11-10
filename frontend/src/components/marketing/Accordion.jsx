import { useId, useState } from 'react'

/* Accessible accordion.
 *
 * The open/close animation is CSS-only: the panel is a
 * `grid-template-rows: 0fr -> 1fr` track, which is the one collapse that needs
 * no height measurement in JS and no inline style. Animaheight in JS would mean
 * a resize listener, a ResizeObserver and a layout read on every open; this
 * needs none of that and stays correct when the copy changes length.
 *
 * Behaviour follows the WAI-ARIA disclosure pattern rather than the tabs
 * pattern: only one panel is open at a time, `aria-expanded` and `aria-controls`
 * are on the trigger, and the panel is a `region` labelled by its button.
 *
 * `defaultOpenId` keeps the section that was open before a re-render. */

export default function Accordion({ items, defaultOpenId = null, className = '' }) {
  const baseId = useId()
  const [openId, setOpenId] = useState(defaultOpenId)

  return (
    <div className={`grid gap-3 ${className}`}>
      {items.map((item) => {
        const id = `${baseId}-${item.id}`
        const open = openId === item.id

        return (
          <div
            key={item.id}
            className="rnet-mk-accordion"
            data-open={open ? 'true' : 'false'}
            data-animate="fade-up"
          >
            <h3 className="m-0">
              <button
                type="button"
                id={`${id}-trigger`}
                aria-expanded={open}
                aria-controls={`${id}-panel`}
                onClick={() => setOpenId(open ? null : item.id)}
                className="rnet-mk-accordion-btn rnet-press text-heading"
              >
                <span className="flex items-center gap-3">
                  {item.Icon && (
                    <item.Icon
                      className={`h-5 w-5 shrink-0 ${open ? 'text-primary' : 'rnet-text-plum-soft'}`}
                      aria-hidden="true"
                    />
                  )}
                  <span className="font-semibold">{item.title}</span>
                </span>
                <span className="rnet-mk-plus" aria-hidden="true" />
              </button>
            </h3>

            {/* Stays mounted when closed: collapsed by the grid track rather
                than unmounted, so find-in-page can still reach the answer. */}
            <div
              id={`${id}-panel`}
              role="region"
              aria-labelledby={`${id}-trigger`}
              className="rnet-mk-accordion-panel"
            >
              <div>
                <div className="rnet-mk-accordion-body px-4 pb-4 text-sm leading-relaxed text-mauve sm:px-5">
                  {item.body}
                </div>
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}