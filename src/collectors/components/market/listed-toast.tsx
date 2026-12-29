'use client';

import Link from '@/link';
import { motion } from 'motion/react';
import { ArrowUpRight, Tag } from 'lucide-react';
import { VsMark } from '@/components/market/trade-rows';
import { getCollection } from '@/lib/data/collections';
import { quote } from '@/lib/data/fees';
import { askingPrice, usd } from '@/lib/data/market';
import { formatBsv, formatUsd } from '@/lib/format';
import { Thumb } from '@/components/collectible/thumb';
import type { Collectible } from '@/lib/types';

/**
 * It is on the market.
 *
 * "Listed" and a price is a receipt. The thing a seller actually wants to know
 * one second after pressing the button is what they will be left with, and
 * whether the number they picked was sensible — so the toast carries the
 * proceeds after fees and where the ask sits against the estimate, and a way
 * back to the card to change it.
 *
 * The tag swings in on the corner of the artwork rather than fading, because a
 * price is a thing you attach to something.
 */
export function ListedToast({
  item,
  price,
  changed = false,
}: {
  item: Collectible;
  price: number;
  /** True when the item was already up and the ask moved. */
  changed?: boolean;
}) {
  const collection = getCollection(item.collection);
  const breakdown = quote(price, item.collection);

  return (
    <div className="flex w-full items-center gap-3.5 rounded-2xl border border-border bg-surface-raised p-3.5 shadow-[0_18px_50px_-20px_rgba(0,0,0,0.7)]">
      <motion.span
        className="relative size-12 shrink-0"
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ type: 'spring', stiffness: 240, damping: 20, mass: 0.8 }}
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
          className="absolute -right-1.5 -bottom-1.5 grid size-6 place-items-center rounded-full bg-brand ring-2 ring-surface-raised"
          initial={{ scale: 0.3, rotate: -40, opacity: 0 }}
          animate={{ scale: 1, rotate: 0, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 420, damping: 16, delay: 0.18 }}
        >
          <Tag className="size-3 text-primary-foreground" />
        </motion.span>
      </motion.span>

      <motion.span
        className="min-w-0 flex-1"
        initial={{ opacity: 0, x: -8 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 0.1, duration: 0.28 }}
      >
        <span className="block truncate text-[0.9rem] leading-tight font-bold">
          {changed ? 'Price changed' : 'Listed'} · {formatBsv(price)} BSV
        </span>
        <span className="block truncate text-[0.74rem] text-muted-foreground tabular-nums">
          {formatUsd(usd(breakdown.proceeds))} to you after fees ·{' '}
          <VsMark price={price} reference={askingPrice(item)} />
        </span>
        <span className="block truncate text-[0.68rem] text-muted-foreground">{collection?.name}</span>
      </motion.span>

      <Link
        href={`/collectible/${encodeURIComponent(item.id)}`}
        className="flex h-9 shrink-0 items-center gap-1 rounded-full bg-secondary px-3.5 text-[0.8rem] font-semibold transition-colors hover:bg-accent"
      >
        Change
        <ArrowUpRight className="size-3.5" />
      </Link>
    </div>
  );
}
