import { useState, useEffect, type RefObject } from 'react';

/**
 * Tracks whether a canvas element is visible in the viewport AND the browser tab is active.
 * Automatically pauses requestAnimationFrame loops when off-screen or hidden.
 */
export function useCanvasActive(ref: RefObject<HTMLElement | null>): boolean {
  const [inView, setInView] = useState(true);
  const [tabVisible, setTabVisible] = useState(() =>
    typeof document !== 'undefined' ? !document.hidden : true,
  );

  useEffect(() => {
    const onVis = () => setTabVisible(!document.hidden);
    document.addEventListener('visibilitychange', onVis);

    const el = ref.current;
    let obs: IntersectionObserver | null = null;
    if (el && typeof IntersectionObserver !== 'undefined') {
      obs = new IntersectionObserver(
        (entries) => {
          if (entries[0]) setInView(entries[0].isIntersecting);
        },
        { threshold: 0.01 },
      );
      obs.observe(el);
    }

    return () => {
      document.removeEventListener('visibilitychange', onVis);
      obs?.disconnect();
    };
  }, [ref]);

  return inView && tabVisible;
}
