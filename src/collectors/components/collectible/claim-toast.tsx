'use client';

import Link from '@/link';
import { motion } from 'motion/react';
import { ArrowUpRight, Check } from 'lucide-react';
import { getCollection } from '@/lib/data/collections';
import { Thumb } from '@/components/collectible/thumb';
import type { Collectible } from '@/lib/types';

/**
 * Something just arrived.
 *
 * A claim is the one way into this wallet that does not cost anything, and the
 * old toast said "Claimed" over a name — which is a receipt rather than a
 * handover. Now the thing itself turns into frame with the mark landing on it
 * a beat later, and there is one way out: open it.
 *
 * The way out matters more than the animation. A claim that leaves you on the
 * scanner has given you something you then have to go and find.
 */
export function ClaimedToast({
  item,
  title = 'Claimed',
}: {
  item: Collectible;
  /** "Claimed" for a scan, "Minted" for a drop. */
  title?: string;
}) {
  const collection = getCollection(item.collection);

  return (
    <div className="flex w-full items-center gap-3 rounded-2xl border border-border bg-surface-raised p-3 shadow-[0_18px_50px_-20px_rgba(0,0,0,0.7)]">
      <motion.span
        initial={{ opacity: 0, scale: 0.7, rotateY: -55 }}
        animate={{ opacity: 1, scale: 1, rotateY: 0 }}
        transition={{ type: 'spring', stiffness: 220, damping: 20, mass: 0.8 }}
        style={{ transformPerspective: 700 }}
        className="relative size-12 shrink-0"
      >
        <Thumb
          src={item.thumb}
          width={item.width}
          height={item.height}
          sizes="48px"
          radius="rounded-xl"
          className="size-full bg-surface"
        />
        <motion.span
          initial={{ scale: 0.3, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 460, damping: 18, delay: 0.22 }}
          className="absolute -right-1.5 -bottom-1.5 flex size-6 items-center justify-center rounded-full bg-brand ring-2 ring-surface-raised"
        >
          <Check className="size-3.5 text-primary-foreground" strokeWidth={3} />
        </motion.span>
      </motion.span>

      <motion.span
        initial={{ opacity: 0, x: -8 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 0.1, duration: 0.28 }}
        className="min-w-0 flex-1"
      >
        <span className="block text-[0.9rem] leading-tight font-bold">
          {title} · {item.shortName}
        </span>
        <span className="block overflow-hidden text-[0.74rem] text-ellipsis whitespace-nowrap text-muted-foreground">
          {collection?.name ?? 'In your collection'}
        </span>
      </motion.span>

      <Link
        href={`/collectible/${encodeURIComponent(item.id)}`}
        className="flex h-9 shrink-0 items-center gap-1 rounded-full bg-brand px-3.5 text-[0.8rem] font-semibold text-primary-foreground transition-[filter] hover:brightness-[1.06]"
      >
        Open
        <ArrowUpRight className="size-3.5" />
      </Link>
    </div>
  );
}
