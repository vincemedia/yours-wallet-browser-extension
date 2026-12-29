'use client';

import Link from '@/link';
import { motion } from 'motion/react';
import { ArrowUpRight, Banknote, Gift, Tag } from 'lucide-react';
import { Thumb } from '@/components/collectible/thumb';
import { getCollection } from '@/lib/data/collections';
import { usd } from '@/lib/data/market';
import { formatBsv, formatUsd } from '@/lib/format';
import type { Arrival } from '@/lib/arrivals';

/**
 * Something turned up.
 *
 * The one toast in this app that is not a receipt for something the user just
 * did, so it has to announce itself rather than confirm: the artwork arrives
 * first and the badge drops onto its corner a beat later, which is the same
 * move the listing toast makes and reads here as a thing landing.
 *
 * Every one of them offers the way on — to the card, to the money, to whoever
 * sent it. A notification you cannot act on is a notification that should have
 * been a line in a log.
 */
export function ArrivalToast({ arrival }: { arrival: Arrival }) {
  const money = arrival.kind === 'payment';
  const item = money ? undefined : arrival.item;
  const collection = item ? getCollection(item.collection) : undefined;

  const Badge = arrival.kind === 'gift' ? Gift : arrival.kind === 'sale' ? Tag : Banknote;

  const title =
    arrival.kind === 'gift'
      ? `${arrival.from} sent you ${item!.shortName}`
      : arrival.kind === 'sale'
        ? `${item!.shortName} sold`
        : `${arrival.from} paid you`;

  const body =
    arrival.kind === 'gift'
      ? arrival.note
      : arrival.kind === 'sale'
        ? `${formatBsv(arrival.proceeds)} BSV from ${arrival.to} · ${formatUsd(usd(arrival.proceeds))}`
        : `${arrival.amount} ${arrival.ticker} · ${arrival.note}`;

  const href = arrival.kind === 'payment' ? '/coins' : `/collectible/${encodeURIComponent(item!.id)}`;

  return (
    <div className="flex w-full items-center gap-3.5 rounded-2xl border border-border bg-surface-raised p-3.5 shadow-[0_18px_50px_-20px_rgba(0,0,0,0.7)]">
      <motion.span
        className="relative size-12 shrink-0"
        initial={{ opacity: 0, scale: 0.78, y: -10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 260, damping: 19, mass: 0.8 }}
      >
        {item ? (
          <Thumb
            src={item.thumb}
            width={item.width}
            height={item.height}
            sizes="48px"
            radius="rounded-xl"
            className="size-full bg-surface"
          />
        ) : (
          <span className="grid size-full place-items-center rounded-xl bg-surface">
            <Banknote className="size-5 text-brand-ink" />
          </span>
        )}
        <motion.span
          className="absolute -right-1.5 -bottom-1.5 grid size-6 place-items-center rounded-full bg-brand ring-2 ring-surface-raised"
          initial={{ scale: 0.3, rotate: -40, opacity: 0 }}
          animate={{ scale: 1, rotate: 0, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 420, damping: 16, delay: 0.2 }}
        >
          <Badge className="size-3 text-primary-foreground" />
        </motion.span>
      </motion.span>

      <motion.span
        className="min-w-0 flex-1"
        initial={{ opacity: 0, x: -8 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 0.12, duration: 0.28 }}
      >
        {/* The name goes on one line and the sentence under it wraps. A
            toast that cuts a stranger's message in half is a toast that
            sends somebody to the inbox to read the rest of it. */}
        <span className="block overflow-hidden text-[0.9rem] leading-tight font-bold text-ellipsis whitespace-nowrap">
          {title}
        </span>
        <span className="mt-0.5 line-clamp-2 block text-[0.74rem] leading-snug text-pretty text-muted-foreground tabular-nums">
          {body}
        </span>
        {collection ? (
          <span className="mt-0.5 block overflow-hidden text-[0.68rem] text-ellipsis whitespace-nowrap text-muted-foreground">
            {collection.name}
          </span>
        ) : null}
      </motion.span>

      <Link
        href={href}
        className="flex h-9 shrink-0 items-center gap-1 rounded-full bg-secondary px-3.5 text-[0.8rem] font-semibold transition-colors hover:bg-accent"
      >
        {arrival.kind === 'sale' ? 'See' : 'Open'}
        <ArrowUpRight className="size-3.5" />
      </Link>
    </div>
  );
}
