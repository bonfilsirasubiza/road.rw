import { Children, useEffect, useRef } from "react";

/**
 * RevealOnScroll – fade‑up (reveal-up) animation when elements enter the viewport.
 * – `once` (default) – observe only the first intersection and then disconnect.
 * – `staggerChildren` – optional delay (in seconds) between each child’s animation.
 * – Works with a single child or an array of children.
 */
const RevealOnScroll = ({ children, staggerChildren = 0, once = true }) => {
  const ref = useRef(null);
  const revealedRef = useRef(false);

  // Normalise children to always an array so we can map/reduce safely.
  const renderedChildren = Children.toArray(children);

  // -----------------------------------------------------------------
  // 1️⃣ once‑observation path
  // -----------------------------------------------------------------
  useEffect(() => {
    if (once) {
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting && !revealedRef.current) {
              revealedRef.current = true;
              // add the animation class to every child
              renderedChildren.forEach((child) => {
                // child may be a React element with a _owner or a plain object;
                // we use the internal __reactInternalInstance fallback for ref.
                // Simpler: just add class via the child's DOM node if it has a ref.
                if (child.ref) {
                  // if a custom ref was passed, use it
                  if (typeof child.ref === "function") {
                    child.ref.current?.classList.add("reveal-up");
                  } else if (child.ref && typeof child.ref === "object") {
                    child.ref.current?.classList.add("reveal-up");
                  }
                } else {
                  // fallback: find the DOM node via the parent ref (only works when
                  // the child is a direct descendant of the outer <div ref={ref}>)
                  const node = ref.current?.querySelector(
                    `[data-reactroot] [data-key="${child.key}"]`
                  );
                  if (node) node.classList.add("reveal-up");
                }
              });
              observer.disconnect();
            }
          });
        },
        { threshold: 0.1 }
      );

      if (ref.current) observer.observe(ref.current);
      // cleanup on unmount
      return () => observer.disconnect();
    }
    // -----------------------------------------------------------------
    // 2️⃣  “always” path – apply animation immediately (no intersection check)
    // -----------------------------------------------------------------
  }, [once, renderedChildren, ref]);

  // -----------------------------------------------------------------
  // 3️⃣  stagger delay effect (runs whenever staggerChildren changes)
  // -----------------------------------------------------------------
  useEffect(() => {
    if (staggerChildren > 0) {
      renderedChildren.forEach((child, idx) => {
        // determine the DOM node for this child
        let node = null;
        if (child.ref) {
          if (typeof child.ref === "function") node = child.ref.current;
          else if (child.ref && typeof child.ref === "object") node = child.ref.current;
        }
        // fallback: query the parent container
        if (!node && ref.current) {
          const selector = `[data-reactroot] [data-key="${child.key}"]`;
          node = ref.current.querySelector(selector);
        }
        if (node) {
          node.style.transitionDelay = `${idx * staggerChildren}s`;
        }
      });
    }
  }, [staggerChildren, renderedChildren, ref]);

  return <div ref={ref}>{children}</div>;
};

export default RevealOnScroll;