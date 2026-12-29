'use client';

import { motion } from 'motion/react';
import { AccountAvatar } from '@/components/avatar';
import type { Account } from '@/lib/types';

/**
 * Changing your face.
 *
 * The old picture stays where it is and the new one arrives in front of it,
 * turned away and too close, then swings flat and drops into the same spot — a
 * card being slotted into a frame rather than a value being replaced. A ring
 * goes out on impact, which is the only thing that makes the swap read as
 * landing rather than as fading.
 *
 * Taking one off runs the same move backwards: the mark is the thing arriving.
 */

const SETTLE = { type: 'spring' as const, stiffness: 230, damping: 19, mass: 0.85 };

export function AvatarSwapped({
  account,
  before,
  after,
  title,
  line,
}: {
  account: Account;
  /** What was being worn, drawn underneath. */
  before: Account;
  /** What is being worn now, drawn landing on top. */
  after: Account;
  title: string;
  line: string;
}) {
  return (
    <div className="flex w-full items-center gap-3.5 rounded-2xl border border-border bg-surface-raised p-3.5 shadow-[0_18px_50px_-20px_rgba(0,0,0,0.7)]">
      <span className="relative grid size-12 shrink-0 place-items-center">
        {/* The ring: timed to the landing, not to the mount. */}
        <motion.span
          aria-hidden
          className="absolute size-12 rounded-full border-2 border-[var(--brand-mint)]"
          initial={{ scale: 0.7, opacity: 0 }}
          animate={{ scale: [0.7, 0.9, 2.1], opacity: [0, 0.75, 0] }}
          transition={{ duration: 0.9, times: [0, 0.34, 1], ease: 'easeOut' }}
        />

        {/* Underneath, sinking back as the new one lands on it. */}
        <motion.span
          className="absolute"
          initial={{ opacity: 1, scale: 1 }}
          animate={{ opacity: 0, scale: 0.86 }}
          transition={{ duration: 0.42, delay: 0.16, ease: [0.4, 0, 1, 1] }}
        >
          <AccountAvatar account={before} size={48} />
        </motion.span>

        <motion.span
          className="relative"
          initial={{ opacity: 0, scale: 1.7, rotateY: -72, y: -10 }}
          animate={{ opacity: 1, scale: 1, rotateY: 0, y: 0 }}
          transition={SETTLE}
          style={{ transformPerspective: 600 }}
        >
          <AccountAvatar account={after} size={48} className="ring-2 ring-[var(--brand-mint)]" />
        </motion.span>
      </span>

      <motion.span
        initial={{ opacity: 0, x: -8 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 0.18, duration: 0.28 }}
        className="min-w-0 flex-1"
      >
        <span className="block overflow-hidden text-[0.9rem] leading-tight font-bold text-ellipsis whitespace-nowrap">
          {title}
        </span>
        <span className="block overflow-hidden text-[0.74rem] text-ellipsis whitespace-nowrap text-muted-foreground">
          {line}
        </span>
      </motion.span>

      <span className="sr-only">{account.name}</span>
    </div>
  );
}
