'use client';

import { useEffect, useLayoutEffect, useRef } from 'react';
import { useReducedMotion } from 'motion/react';
import { cn } from '@/lib/utils';

/**
 * A figure that counts up to itself.
 *
 * Only for the big ones — a collection's value, a market's volume, a balance.
 * Counting a row of eight-pixel numbers is noise; counting the one number a
 * screen is about is the difference between a total that is printed and a total
 * that is arrived at.
 *
 * Driven by rAF against a clock rather than a per-frame increment, so the
 * duration is the duration whatever the frame rate, and it lands exactly on the
 * target rather than near it. Written straight to the DOM node, because a 900ms
 * count at 120Hz is a hundred renders of a tree that has not otherwise changed.
 */

/** Layout effect on the client, plain effect on the server, no warning either way. */
const useBeforePaint = typeof window === 'undefined' ? useEffect : useLayoutEffect;

export function AnimatedNumber({
  value,
  format,
  from: origin,
  duration = 900,
  className,
}: {
  value: number;
  /** Formats each intermediate value; keep it cheap, it runs every frame. */
  format: (n: number) => string;
  /** Where the first count starts. Defaults to zero, or to the value if negative. */
  from?: number;
  duration?: number;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const reduced = useReducedMotion();

  // What the node is showing right now, which is also where the next count
  // begins. Tracking the figure on screen rather than "the last target" is what
  // makes an interrupted count resume instead of snap: Strict Mode runs every
  // effect twice, and a flag saying "already counted" would mean the second run
  // cancels the first and prints the total.
  const displayed = useRef<number | null>(null);

  // Held in a ref rather than a dependency: an inline formatter is a new
  // function on every render, and a re-run mid-count is a cancelled rAF. The
  // handover is its own effect, declared first so it lands before the count
  // below reads it.
  const formatter = useRef(format);
  useBeforePaint(() => {
    formatter.current = format;
  });

  useBeforePaint(() => {
    const node = ref.current;
    if (!node) return;
    const render = formatter.current;

    // The first count climbs from the floor, because arriving at a total is the
    // whole point. Later ones start from whatever is on screen, so spending
    // walks the balance down instead of dropping to zero and climbing back up
    // to a smaller number.
    const start = displayed.current ?? origin ?? Math.min(0, value);
    const end = value;
    displayed.current = start;

    if (reduced || start === end) {
      displayed.current = end;
      node.textContent = render(end);
      return;
    }

    let raf = 0;
    const began = performance.now();
    const tick = (now: number) => {
      // Clamped at both ends. A frame callback carries the timestamp of the
      // frame it belongs to, which can predate the layout effect that queued
      // it, and an unclamped first frame reads as a number below zero.
      const t = Math.max(0, Math.min(1, (now - began) / duration));
      // Quintic ease-out: fast enough to read as a count, settled before it
      // outstays its welcome.
      const eased = 1 - (1 - t) ** 5;
      const at = t < 1 ? start + (end - start) * eased : end;
      displayed.current = at;
      node.textContent = render(at);
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    node.textContent = render(start);
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, origin, duration, reduced]);

  return (
    <span ref={ref} className={cn('tabular-nums', className)}>
      {/* React renders the settled figure, which keeps the server markup and
          the scripting-off case honest; the effect overwrites it before paint
          and counts back up to it. */}
      {format(value)}
    </span>
  );
}
