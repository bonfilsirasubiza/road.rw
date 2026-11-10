import { Children, isValidElement, useEffect, useState } from 'react'

/* Word-by-word headline reveal.
 *
 * Reuses the homepage's `.rnet-word-mask` / `.rnet-word` primitives verbatim, so
 * these pages get the same blur-to-sharp, mask-rise sequence as the home hero
 * with no second implementation to drift away from it. `.rnet-hero-ready` is the
 * class the shared sheet watches, and it is what releases the words.
 *
 * The gate is applied a frame after mount on purpose. Those rules are plain
 * `transition`s, so if the class were present on first paint the words would
 * render in their final state and nothing would animate — the sequence would
 * silently become a no-op. One frame of hidden words, then the class lands.
 *
 * Element children are walked rather than dropped, so the accent span in a
 * heading like `Built for <GradientText>Meaningful Connection</GradientText>`
 * animates its own words individually while keeping the gradient: the element's
 * className is pushed down onto each word it produced.
 *
 * Words are separated by plain space text nodes rather than by styled spans.
 * `.rnet-word` is `display: inline-block`, so a literal space between two of them
 * renders a real gap, wraps normally, and is read as one heading by assistive
 * tech — no decorative nodes and no duplicated text to hide. */

/* `--i` is a word index, not a node index, so the stagger counts words only and
   spaces do not consume a step. */
function walk(node, state) {
  if (typeof node === 'string' || typeof node === 'number') {
    const words = String(node).split(/\s+/).filter(Boolean)
    words.forEach((word, i) => {
      if (state.count > 0 || i > 0) state.out.push(' ')
      state.out.push(
        <span className="rnet-word-mask" key={state.count}>
          <span className={`rnet-word ${state.cls}`} style={{ '--i': state.count }}>
            {word}
          </span>
        </span>,
      )
      state.count += 1
    })
    return
  }

  if (isValidElement(node)) {
    const prevCls = state.cls
    if (typeof node.props.className === 'string' && node.props.className.trim()) {
      state.cls = [prevCls, node.props.className].filter(Boolean).join(' ')
    }
    Children.toArray(node.props.children).forEach((child) => walk(child, state))
    state.cls = prevCls
  }
}

export default function RevealWords({ children, className = '', as: Tag = 'h1' }) {
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => setReady(true))
    return () => window.cancelAnimationFrame(frame)
  }, [])

  /* The key is the word index, not a random id: word order is derived from
   children and so is stable, and a key that changed on every render would
   remount every word on the `ready` flip and replay the whole sequence. */
  const state = { out: [], count: 0, cls: '' }
  Children.toArray(children).forEach((child) => walk(child, state))

  return (
    <Tag className={`${ready ? 'rnet-hero-ready' : ''} ${className}`.trim()}>{state.out}</Tag>
  )
}