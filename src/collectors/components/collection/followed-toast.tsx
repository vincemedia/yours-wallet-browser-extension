'use client';

import Image from '@/image';
import Link from '@/link';
import { motion } from 'motion/react';
import { ArrowUpRight, Heart } from 'lucide-react';
import { marketStats } from '@/lib/data/market';
import { formatBsv, formatPercent } from '@/lib/format';
import type { Collection } from '@/lib/types';
import { cn } from '@/lib/utils';

/**
 * You are watching this one now.
 *
 * Following is a promise about the future — you will hear when the floor
 * moves — so the toast says what the floor is right now, which is the number
 * every alert after this one will be measured against. Without it the promise
 * is a word with nothing under it.
 *
 * And a way to the rest of them, because the second question after "am I
 * following this?" is "what else am I following?".
 */
export function FollowedToast({
  collection,
  count,
}: {
  collection: Collection;
  /** How many sets are being watched now, including this one. */
  count: number;
}) {
  const stats = marketStats(collection.slug);

  return (
    <div className="flex w-full items-center gap-3.5 rounded-2xl border border-border bg-surface-raised p-3.5 shadow-[0_18px_50px_-20px_rgba(0,0,0,0.7)]">
      <motion.span
        className="relative size-12 shrink-0"
        initial={{ opacity: 0, scale: 0.84 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ type: 'spring', stiffness: 240, damping: 20, mass: 0.8 }}
      >
        <span className="relative block size-full overflow-hidden rounded-xl">
          <Image src={collection.cardArt.thumb} alt="" fill sizes="48px" className="object-cover" />
        </span>
        {/* One beat, like something registering. */}
        <motion.span
          className="absolute -right-1.5 -bottom-1.5 grid size-6 place-items-center rounded-full bg-brand ring-2 ring-surface-raised"
          initial={{ scale: 0.3, opacity: 0 }}
          animate={{ scale: [0.3, 1.18, 1], opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.16, ease: 'easeOut' }}
        >
          <Heart className="size-3 fill-current text-primary-foreground" />
        </motion.span>
      </motion.span>

      <motion.span
        className="min-w-0 flex-1"
        initial={{ opacity: 0, x: -8 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 0.1, duration: 0.28 }}
      >
        <span className="block truncate text-[0.9rem] leading-tight font-bold">Following {collection.name}</span>
        <span className="block truncate text-[0.74rem] text-muted-foreground tabular-nums">
          Floor {formatBsv(stats.floor)} BSV ·{' '}
          <span className={cn('font-semibold', stats.change24h >= 0 ? 'text-positive' : 'text-destructive')}>
            {formatPercent(stats.change24h)}
          </span>{' '}
          today
        </span>
        <span className="block truncate text-[0.68rem] text-muted-foreground">You hear when it moves</span>
      </motion.span>

      <Link
        href="/following"
        className="flex h-9 shrink-0 items-center gap-1 rounded-full bg-secondary px-3.5 text-[0.8rem] font-semibold transition-colors hover:bg-accent"
      >
        All {count}
        <ArrowUpRight className="size-3.5" />
      </Link>
    </div>
  );
}
