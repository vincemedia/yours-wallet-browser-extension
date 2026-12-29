'use client';

import { motion } from 'motion/react';
import { hashUnit } from '@/lib/rng';
import { cn } from '@/lib/utils';

/**
 * The light and the sparks of an opening.
 *
 * Two pieces, both of them aria-hidden decoration over a thing that has
 * already happened: a fan of rays out of the torn top, and a scatter of
 * four-point sparkles. Neither carries information — the card underneath is
 * the information — so both are free to be loud for three quarters of a
 * second and then be gone.
 *
 * Positions come from `hashUnit` rather than `Math.random`, because this is
 * rendered on a page the server has already drawn and a sparkle in a
 * different place on each is a hydration mismatch over confetti.
 */

/** A four-point star, the shape a sparkle has been since cel animation. */
function Star({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <svg viewBox="0 0 24 24" className={className} style={style} aria-hidden>
      <path
        d="M12 0c.5 6.4 5.1 11 11.5 11.5C17.1 12 12.5 16.6 12 23c-.5-6.4-5.1-11-11.5-11.5C6.9 11 11.5 6.4 12 0Z"
        fill="currentColor"
      />
    </svg>
  );
}

/**
 * God rays out of the opening.
 *
 * A cone of hard spokes from a point, which is what light does through a gap
 * rather than the soft disc this used to draw. Anchored at the bottom of its
 * own box so the point sits on the tear and the fan opens upward.
 */
export function Rays({ className, delay = 0 }: { className?: string; delay?: number }) {
  return (
    <motion.span
      aria-hidden
      className={cn('pointer-events-none absolute block', className)}
      initial={{ opacity: 0, scale: 0.4 }}
      animate={{ opacity: [0, 0.9, 0.55, 0], scale: [0.4, 1.05, 1.18, 1.3] }}
      transition={{ duration: 1.15, delay, ease: [0.16, 1, 0.3, 1] }}
      style={{
        background:
          'repeating-conic-gradient(from -96deg at 50% 100%, rgba(255,255,255,0.9) 0deg 1.4deg, rgba(255,255,255,0) 1.4deg 8.5deg)',
        WebkitMaskImage: 'radial-gradient(60% 85% at 50% 100%, #000 10%, rgba(0,0,0,0.5) 45%, transparent 78%)',
        maskImage: 'radial-gradient(60% 85% at 50% 100%, #000 10%, rgba(0,0,0,0.5) 45%, transparent 78%)',
        mixBlendMode: 'screen',
      }}
    />
  );
}

/**
 * Sparks thrown out of the opening and left hanging around the card.
 *
 * `from` decides the arc: out of the torn top they fly up and outward, and
 * around a revealed card they arrive in place and twinkle. Same component,
 * because they are the same sparkle at two moments and two of them would
 * drift apart.
 */
export function Sparkles({
  seed,
  count = 9,
  from = 'below',
  delay = 0,
  className,
}: {
  seed: string;
  count?: number;
  /** "below": thrown upward out of a gap. "around": settling on a card. */
  from?: 'below' | 'around';
  delay?: number;
  className?: string;
}) {
  return (
    <span aria-hidden className={cn('pointer-events-none absolute inset-0 block', className)}>
      {Array.from({ length: count }, (_, i) => {
        const a = hashUnit(`${seed}:spark:${i}`);
        const b = hashUnit(`${seed}:spark:${i}:b`);
        const size = 9 + a * 16;
        // Thrown: start at the gap and fan out and up. Settled: scattered over
        // the card, nudged outward just enough to breathe.
        const x = from === 'below' ? (a - 0.5) * 150 : (a - 0.5) * 110;
        const y = from === 'below' ? -40 - b * 130 : (b - 0.5) * 150;
        return (
          <motion.span
            key={i}
            className="absolute top-1/2 left-1/2 block text-white"
            style={{ width: size, height: size, marginLeft: -size / 2, marginTop: -size / 2 }}
            initial={{ opacity: 0, scale: 0.2, x: from === 'below' ? 0 : x, y: from === 'below' ? 40 : y }}
            animate={{
              opacity: [0, 1, 0],
              scale: [0.2, 1, 0.3],
              x,
              y,
              rotate: (a - 0.5) * 90,
            }}
            transition={{
              duration: from === 'below' ? 1 + b * 0.5 : 1.4 + b * 0.8,
              delay: delay + a * (from === 'below' ? 0.3 : 0.5),
              ease: 'easeOut',
              repeat: from === 'around' ? Infinity : 0,
              repeatDelay: from === 'around' ? 0.9 + a : 0,
            }}
          >
            <Star className="size-full drop-shadow-[0_0_6px_rgba(255,255,255,0.9)]" />
          </motion.span>
        );
      })}
    </span>
  );
}
