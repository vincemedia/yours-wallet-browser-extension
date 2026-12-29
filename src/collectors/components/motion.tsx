'use client';

import { MotionConfig } from 'motion/react';

/**
 * One place where reduced motion is honoured for everything scripted.
 *
 * globals.css already collapses the duration tokens for CSS transitions and
 * keyframes, but animations driven in JavaScript — the card reveal, the pack
 * opening, the tab pill, page transitions — never see that media query.
 * `reducedMotion="user"` makes every one of them respect the same preference,
 * reducing transforms to opacity changes rather than removing the feedback
 * entirely.
 */
export function Motion({ children }: { children: React.ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
