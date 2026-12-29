'use client';

import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';
import { useApp } from '@/lib/stores/app-store';
import { cn } from '@/lib/utils';

/**
 * A one-line hint, once.
 *
 * In-product onboarding that is not a tour: a single pointer at the one thing
 * on a screen nobody discovers on their own, dismissed forever on tap. The
 * references put exactly one of these on the Collection screen, pointing at the
 * control that does the most and looks the least like a control.
 *
 * Deliberately not a modal, not a sequence, and not shown until the screen it
 * belongs to has actually been reached.
 */
export function CoachMark({
  id,
  children,
  className,
  /** Which edge the tail points from. */
  tail = 'bottom',
  /**
   * Where along that edge the tail sits, so it lands on what it is about.
   * A number is the tail's centre in pixels from the bubble's leading edge,
   * for pointing at one control in a row of them.
   */
  anchor = 'start',
  /**
   * Whether this one has anything to say yet. A hint about a thing the screen
   * is not currently drawing is a hint about nothing.
   */
  when = true,
}: {
  id: string;
  children: React.ReactNode;
  className?: string;
  tail?: 'top' | 'bottom';
  anchor?: 'start' | 'end' | number;
  when?: boolean;
}) {
  const seen = useApp((s) => s.seenCoach);
  const dismiss = useApp((s) => s.dismissCoach);

  const show = when && !seen.includes(id);

  return (
    <AnimatePresence>
      {show ? (
        <motion.div
          /**
           * Dropped in, with a wobble.
           *
           * It arrives from above whichever edge its tail is on, overshoots,
           * and settles — and the two axes are squashed against each other on
           * the way, so the bubble gives when it lands rather than stopping
           * dead. Low stiffness and light damping is what makes that read as
           * jelly instead of as a spring; the same numbers at twice the
           * stiffness read as a notification.
           */
          initial={{ opacity: 0, y: tail === 'bottom' ? -14 : 14, scaleX: 0.9, scaleY: 1.08 }}
          animate={{ opacity: 1, y: 0, scaleX: 1, scaleY: 1 }}
          exit={{ opacity: 0, scale: 0.95, y: tail === 'bottom' ? -6 : 6 }}
          transition={{
            opacity: { duration: 0.18, ease: 'easeOut' },
            y: { type: 'spring', stiffness: 260, damping: 12, mass: 0.8 },
            scaleX: { type: 'spring', stiffness: 220, damping: 10, mass: 0.7, delay: 0.04 },
            scaleY: { type: 'spring', stiffness: 220, damping: 10, mass: 0.7, delay: 0.04 },
          }}
          // Shrinks to its own copy, and never past a comfortable measure. A
          // hint that stretches the width of the column reads as a banner,
          // which is the one thing it is not.
          className={cn('relative z-20 w-fit max-w-[min(100%,19rem)]', className)}
        >
          {/* `items-center`: one or two lines of hint with a 28px button beside
              them reads as a row, and a row whose button rides the first line
              looks like the button belongs to the first line. */}
          {/* The one place in the app that inverts the page. The green is
              the brand and the brand is on buttons; a hint wearing it competes
              with the thing it is pointing at, and on a tinted set screen it
              fights the artwork too. Paper-on-ink here, ink-on-paper in light,
              which reads as an aside in either. */}
          <div className="flex items-center gap-2.5 rounded-2xl bg-foreground py-3 pr-3 pl-4 text-background shadow-[0_14px_40px_-18px_rgba(0,0,0,0.75)]">
            {/* No `flex-1`: inside a shrink-to-fit bubble it would push the
                paragraph out to the measure it is allowed rather than the one
                the words need, which is how a hint becomes a banner. And not
                `text-balance` either: balancing shortens every line but leaves
                the box at its max width, so the pill ends up visibly wider than
                the words it holds. `text-pretty` fills the lines and only
                guards the last one. */}
            <p className="min-w-0 text-[0.82rem] leading-snug font-medium text-pretty">{children}</p>
            <button
              type="button"
              aria-label="Got it"
              onClick={() => dismiss(id)}
              className="-m-1 flex size-7 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-background/15"
            >
              <X className="size-3.5" />
            </button>
          </div>
          <span
            aria-hidden
            className={cn(
              'absolute size-3 rotate-45 bg-foreground',
              tail === 'bottom' ? '-bottom-1' : '-top-1',
              typeof anchor === 'number' ? undefined : anchor === 'start' ? 'left-7' : 'right-7',
            )}
            // The tail is 12px square, so half of it comes off the offset to
            // put its point, rather than its corner, on the target.
            style={typeof anchor === 'number' ? { left: anchor - 6 } : undefined}
          />
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
