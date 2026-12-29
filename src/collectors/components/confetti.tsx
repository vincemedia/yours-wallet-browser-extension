'use client';

import { useMemo } from 'react';
import { motion } from 'motion/react';
import { rng } from '@/lib/rng';
import { cn } from '@/lib/utils';

/**
 * The one moment the app is allowed to celebrate.
 *
 * Kept to the three greens the primary button is made of, because confetti in
 * eight colours is a party favour and confetti in the brand's own gradient is
 * the product agreeing with you. Fired once, from the middle, and gone in a
 * second and a half — long enough to register, short enough that the thing you
 * just bought is never behind it for long.
 *
 * Seeded rather than random: the burst is laid out during render, and a render
 * that disagrees with the server is a hydration error rather than a party.
 * `MotionConfig reducedMotion="user"` flattens it for anyone who has asked.
 */

/** The primary call to action, taken apart. */
const PAPER = ['#a1ff8b', '#5fe493', '#34d399', '#ffffff'];

export function Confetti({
  seed,
  pieces = 34,
  className,
}: {
  /** Anything stable — usually the id of the thing being celebrated. */
  seed: string;
  pieces?: number;
  className?: string;
}) {
  const burst = useMemo(() => {
    const r = rng(`confetti:${seed}`);
    return Array.from({ length: pieces }, (_, i) => {
      // Fired up and out, then let go. The spread is widest across and
      // shallowest down, which is what a handful thrown in the air does.
      const angle = r.range(-Math.PI * 0.92, -Math.PI * 0.08);
      const force = r.range(90, 260);
      return {
        i,
        x: Math.cos(angle) * force * r.range(0.8, 1.6),
        lift: Math.sin(angle) * force,
        fall: r.range(220, 420),
        spin: r.range(-520, 520),
        size: r.range(5, 10),
        long: r.chance(0.45),
        paint: PAPER[r.int(0, PAPER.length - 1)],
        delay: r.range(0, 0.12),
        life: r.range(1.1, 1.7),
      };
    });
  }, [seed, pieces]);

  return (
    <div aria-hidden className={cn('pointer-events-none absolute inset-0 overflow-hidden', className)}>
      {burst.map((bit) => (
        <motion.span
          key={bit.i}
          className="absolute top-[38%] left-1/2 block"
          style={{
            width: bit.size,
            height: bit.long ? bit.size * 2.4 : bit.size,
            borderRadius: bit.long ? 2 : 999,
            background: bit.paint,
          }}
          initial={{ opacity: 0, x: 0, y: 0, rotate: 0, scale: 0.6 }}
          animate={{
            opacity: [0, 1, 1, 0],
            x: bit.x,
            y: [0, bit.lift, bit.fall],
            rotate: bit.spin,
            scale: 1,
          }}
          transition={{
            duration: bit.life,
            delay: bit.delay,
            ease: [0.17, 0.67, 0.5, 1],
            times: [0, 0.14, 0.52, 1],
          }}
        />
      ))}
    </div>
  );
}
