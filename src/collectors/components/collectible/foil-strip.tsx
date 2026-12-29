'use client';

import { useEffect, type ReactNode } from 'react';
import { animate, useMotionValue, useReducedMotion, useTransform, type MotionValue, motion } from 'motion/react';
import { STRIP } from '@/lib/pack-tear';

/** A short, steep fold at the moving tip straightens into the loose end.
 * Both parts are cut from the same face. Their slopes meet at the crease,
 * 16% of the wrapper width behind the tear. */
export function FoilStrip({
  children,
  torn,
  progress,
  duration = 0.42,
}: {
  children: ReactNode;
  torn: boolean;
  progress?: MotionValue<number>;
  duration?: number;
}) {
  const automatic = useMotionValue(0);
  const cut = progress ?? automatic;
  const reduce = useReducedMotion();
  const attached = useTransform(cut, (x) => `inset(0 0 0 ${x * 100}%)`);
  const fold = useTransform(cut, (x) => `inset(0 ${100 - x * 100}% 0 ${Math.max(0, x * 100 - 16.2)}%)`);
  const loose = useTransform(cut, (x) => `inset(0 ${Math.min(100, 116 - x * 100)}% 0 0)`);
  const pivot = useTransform(cut, (x) => `${100 * x}% 11%`);
  const tip = useTransform(cut, (x) => `${100 * x}%`);
  const curl = useTransform(cut, [0, 0.12, 0.6, 1], [0, 4, 8, 12]);
  const glare = useTransform(cut, [0, 0.04, 0.96, 1], [0, 1, 1, 0]);
  // Translate by the difference in slopes. Use the wrapper width as the
  // unit so a short gift pack bends the same way as a tall booster.
  const bend = useTransform(cut, [0, 0.15, 1], [0, 31, 26]);
  const rise = useTransform(
    () => `${-16 * (Math.tan((bend.get() * Math.PI) / 180) - Math.tan((curl.get() * Math.PI) / 180))}cqw`,
  );

  useEffect(() => {
    if (!torn) {
      cut.set(0);
      return;
    }
    const playback = animate(cut, 1, { duration: reduce ? 0 : duration, ease: 'linear' });
    return () => playback.stop();
  }, [torn, cut, duration, reduce]);

  return (
    <motion.span
      aria-hidden
      className="pointer-events-none absolute inset-0 z-10 block [container-type:inline-size]"
      style={{ backfaceVisibility: 'hidden' }}
      initial={false}
      animate={torn ? { x: '46%', y: '-42%', rotate: 18, opacity: 0 } : { x: 0, y: 0, rotate: 0, opacity: 1 }}
      transition={torn && !reduce ? { delay: duration, duration: 0.33, ease: [0.45, 0, 0.9, 0.5] } : { duration: 0 }}
    >
      <motion.span className="absolute inset-0" style={{ clipPath: attached }}>
        <span className="absolute inset-0" style={{ clipPath: STRIP }}>
          {children}
        </span>
      </motion.span>
      <motion.span
        className="absolute inset-0"
        style={{ clipPath: fold, transformOrigin: pivot, skewY: reduce ? 0 : bend }}
      >
        <span className="absolute inset-0" style={{ clipPath: STRIP }}>
          {children}
          <motion.span
            className="absolute inset-y-0 w-[17%] -translate-x-full bg-linear-to-r from-white/35 via-black/25 to-white/50"
            style={{ left: tip }}
          />
        </span>
      </motion.span>
      <motion.span
        className="absolute inset-0"
        style={{ clipPath: loose, transformOrigin: pivot, skewY: reduce ? 0 : curl, y: rise }}
      >
        <span className="absolute inset-0" style={{ clipPath: STRIP }}>
          {children}
        </span>
      </motion.span>
      <motion.span
        className="absolute top-[11.2%] size-1.5 -translate-1/2 rounded-full bg-white shadow-[0_0_5px_2px_white,0_0_14px_5px_#a1ff8b99]"
        style={{ left: tip, opacity: glare }}
      >
        <span className="absolute top-1/2 left-1/2 h-px w-14 -translate-1/2 bg-linear-to-r from-transparent via-white to-transparent" />
      </motion.span>
    </motion.span>
  );
}
