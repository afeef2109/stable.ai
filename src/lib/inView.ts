import { useEffect, useState, type RefObject } from "react";

/** True while the element is within `margin` of the screen. With `once` it then stays true. */
export function useInView(ref: RefObject<Element | null>, { margin = "0px", once = false } = {}) {
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        const now = entries[entries.length - 1].isIntersecting;
        setInView(now);
        if (now && once) io.disconnect();
      },
      { rootMargin: margin },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [ref, margin, once]);
  return inView;
}
