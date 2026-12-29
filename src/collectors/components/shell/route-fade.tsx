'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname } from '@/navigation';
import { cn } from '@/lib/utils';

/**
 * A dissolve between two screens that are two routes.
 *
 * Leaving the intro used to be a cut: the page scrolled off the end and the
 * app was simply there on the next frame, fully formed, which throws away
 * the one moment the whole first run has been building to.
 *
 * It lives in the root layout rather than on either page, because that is the
 * only place that survives the navigation — anything rendered by the page
 * going away goes away with it, which leaves the far side of the fade with
 * nothing to fade out of. Armed by an event rather than a prop for the same
 * reason: the two sides never share a render.
 */
export const FADE_EVENT = 'yours:route-fade';

/** Cover the screen, then go. The wait is the fade this ends up matching. */
export function fadeOut() {
  window.dispatchEvent(new CustomEvent(FADE_EVENT));
}

export function RouteFade() {
  const pathname = usePathname();
  const [covering, setCovering] = useState(false);
  const from = useRef<string | null>(null);

  useEffect(() => {
    const arm = () => {
      from.current = pathname;
      setCovering(true);
    };
    window.addEventListener(FADE_EVENT, arm);
    return () => window.removeEventListener(FADE_EVENT, arm);
  }, [pathname]);

  // Uncovered again once the other route is actually on screen. A beat after,
  // so the new page has had a frame to paint under the cover rather than
  // appearing through a half-faded one.
  useEffect(() => {
    if (!covering) return;
    // The other route arrived: one beat for it to paint, then lift.
    if (from.current !== pathname) {
      const t = window.setTimeout(() => setCovering(false), 60);
      return () => window.clearTimeout(t);
    }
    // And a way out if it never does. A navigation that fails behind a cover
    // is a black screen with no way to know anything went wrong.
    const bail = window.setTimeout(() => setCovering(false), 2400);
    return () => window.clearTimeout(bail);
  }, [covering, pathname]);

  return (
    <div
      aria-hidden
      className={cn(
        'pointer-events-none fixed inset-0 z-[80] bg-background transition-opacity ease-[var(--ease-out-soft)]',
        covering ? 'opacity-100 duration-[var(--dur-base)]' : 'opacity-0 duration-[var(--dur-slow)]',
      )}
    />
  );
}
