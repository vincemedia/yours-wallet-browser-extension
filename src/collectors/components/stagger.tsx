'use client';

import { motion, type Variants } from 'motion/react';
import { cn } from '@/lib/utils';

/**
 * Content that fades up and locks into place, one beat after the next.
 *
 * The whole point is the *lock*: each child overshoots nothing, settles on a
 * spring that is just short of critically damped, and stops. A stagger that
 * bounces reads as decoration; a stagger that arrives and stops reads as the
 * page assembling itself.
 *
 * Deliberately short — 40ms between children, capped so a long grid does not
 * take three seconds to finish. Anything past the first dozen arrives together,
 * because a stagger you have to wait out is a loading screen with extra steps.
 */

const CAP = 12;
const STEP = 0.04;

const container: Variants = {
  hidden: {},
  shown: { transition: { staggerChildren: STEP, delayChildren: 0.02 } },
};

const child: Variants = {
  hidden: { opacity: 0, y: 14 },
  shown: {
    opacity: 1,
    y: 0,
    transition: { type: 'spring', stiffness: 380, damping: 32, mass: 0.8 },
  },
};

export function Stagger({
  children,
  className,
  /** Wait for the element to scroll into view instead of running on mount. */
  whenVisible = false,
  as: Tag = 'div',
}: {
  children: React.ReactNode;
  className?: string;
  whenVisible?: boolean;
  as?: 'div' | 'ul' | 'section';
}) {
  const Component = motion[Tag];
  return (
    <Component
      className={className}
      variants={container}
      initial="hidden"
      {...(whenVisible ? { whileInView: 'shown', viewport: { once: true, margin: '-40px' } } : { animate: 'shown' })}
    >
      {children}
    </Component>
  );
}

export function StaggerItem({
  children,
  className,
  index,
  as: Tag = 'div',
}: {
  children: React.ReactNode;
  className?: string;
  /** Past the cap, items arrive together rather than queueing. */
  index?: number;
  as?: 'div' | 'li';
}) {
  const Component = motion[Tag];
  const late = index != null && index >= CAP;
  return (
    <Component
      className={cn(className)}
      variants={child}
      transition={late ? { duration: 0.24, ease: [0.22, 1, 0.36, 1] } : undefined}
    >
      {children}
    </Component>
  );
}
