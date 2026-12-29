'use client';

import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';

/**
 * A paragraph that keeps its place.
 *
 * A set's description is worth reading and not worth four hundred pixels
 * before anybody has seen the artwork, so it opens inline rather than in a
 * sheet: the page grows under your thumb and nothing else moves.
 *
 * Whether to offer the link is measured, not guessed. A character count is all
 * the server has and it is a decent first answer, but the column is wider on a
 * desktop than on a phone and a "Read all" that opens onto the same three
 * lines is a link that lied. Once the box exists, the box is asked.
 */

const CLAMP = {
  2: 'line-clamp-2',
  3: 'line-clamp-3',
  4: 'line-clamp-4',
} as const;

/** Roughly where the third line ends at this measure. */
const LONG = 165;

export function ReadMore({
  children,
  lines = 3,
  className,
  linkClassName,
}: {
  children: string;
  lines?: 2 | 3 | 4;
  className?: string;
  linkClassName?: string;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLParagraphElement>(null);
  // Null until the paragraph has been measured; the count carries the server
  // render and the first paint, and is overruled the moment there is a box.
  const [clipped, setClipped] = useState<boolean | null>(null);

  useEffect(() => {
    const el = ref.current;
    // Expanded, nothing is clipped and the question has already been answered;
    // re-measuring here is how the "Show less" link disappears under your hand.
    if (!el || open) return;
    const measure = () => setClipped(el.scrollHeight - el.clientHeight > 2);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [children, lines, open]);

  const long = clipped ?? children.length > LONG;

  return (
    <div>
      {/* Clamped whether or not it needs to be, so the measurement above is
          always taken of a clamped box — a paragraph that fits is unaffected
          by a limit it never reaches, and one that stops fitting when the
          window narrows is caught on the next resize. */}
      <p ref={ref} className={cn(className, !open && CLAMP[lines])}>
        {children}
      </p>
      {long ? (
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className={cn(
            'mt-1 text-[0.78rem] font-semibold underline underline-offset-2 transition-opacity hover:opacity-70',
            linkClassName,
          )}
        >
          {open ? 'Show less' : 'Read all'}
        </button>
      ) : null}
    </div>
  );
}
