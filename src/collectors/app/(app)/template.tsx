'use client';

import { motion } from 'motion/react';

/**
 * Every screen arrives the same way: a short rise and fade.
 *
 * A template rather than a layout, because Next remounts a template on every
 * navigation, which is exactly the hook a page transition needs. Deliberately
 * small — 10px and a fifth of a second. A phone app that slides whole screens
 * around on every tap feels slow by the third tap, and the transitions worth
 * noticing in this product are the ones between a grid and a card, not between
 * one route and the next.
 *
 * Reduced motion is handled once, at the root, by MotionConfig.
 */
export default function Template({ children }: { children: React.ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
      className="flex flex-1 flex-col"
    >
      {children}
    </motion.div>
  );
}
