'use client';

import { motion } from 'motion/react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * Keep going.
 *
 * A progress rail under the stack answered a question nobody was asking —
 * "how far through am I" — in the one place where the only thing worth saying
 * is "there is more below this". Three chevrons falling one after another say
 * that without a word, and keep saying it, because somebody who has stopped
 * scrolling is exactly who the cue is for.
 *
 * The loop is three staggered fades rather than one moving arrow: a single
 * glyph travelling down and resetting reads as a thing being dragged, and the
 * eye follows it back up. Each chevron lighting in turn only ever moves one
 * way.
 *
 * Sideways for anything that is turned rather than scrolled. Same cue, same
 * three beats, pointing where the gesture goes.
 */
export function ScrollChevrons({
  visible = true,
  direction = 'down',
  className,
}: {
  visible?: boolean;
  direction?: 'down' | 'right';
  className?: string;
}) {
  const across = direction === 'right';
  const Icon = across ? ChevronRight : ChevronDown;

  return (
    <motion.span
      aria-hidden
      className={cn(
        'pointer-events-none flex items-center',
        across ? '-space-x-2.5' : 'flex-col -space-y-2.5',
        className,
      )}
      animate={{ opacity: visible ? 1 : 0 }}
      transition={{ duration: 0.3 }}
    >
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          // Reduced motion gets the shape and none of the pulse: the arrows
          // still point the way they point, which is the whole message.
          animate={
            across ? { opacity: [0.15, 0.9, 0.15], x: [-2, 2, -2] } : { opacity: [0.15, 0.9, 0.15], y: [-2, 2, -2] }
          }
          transition={{
            duration: 1.6,
            repeat: Infinity,
            ease: 'easeInOut',
            delay: i * 0.18,
          }}
        >
          <Icon className="size-5" strokeWidth={2.5} />
        </motion.span>
      ))}
    </motion.span>
  );
}
