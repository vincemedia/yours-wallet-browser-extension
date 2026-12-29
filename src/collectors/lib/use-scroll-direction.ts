'use client';

import { useEffect, useState } from 'react';

/** Ignore the shiver of a finger resting on the glass. */
const THRESHOLD = 8;
/** Near the top everything is open, whatever the last gesture was. */
const AT_TOP = 48;

/**
 * True while the page is being scrolled down, false on the way back up.
 *
 * For chrome that should get out of the way of the artwork and come back the
 * moment you reach for it. Deliberately hysteretic: direction only flips once a
 * gesture has travelled far enough to be a gesture, so a bar does not flicker
 * under a thumb that has not decided yet.
 */
export function useScrolledDown(): boolean {
  const [down, setDown] = useState(false);

  useEffect(() => {
    let last = window.scrollY;
    let frame = 0;

    const read = () => {
      frame = 0;
      const y = window.scrollY;
      if (y < AT_TOP) {
        last = y;
        setDown(false);
        return;
      }
      if (Math.abs(y - last) < THRESHOLD) return;
      setDown(y > last);
      last = y;
    };

    const onScroll = () => {
      // One read per frame: scroll fires far more often than it paints.
      if (!frame) frame = requestAnimationFrame(read);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  return down;
}
