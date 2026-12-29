'use client';

import Link from '@/link';
import { motion } from 'motion/react';
import { ArrowLeftRight, Check, Hourglass } from 'lucide-react';
import { AccountAvatar } from '@/components/avatar';
import { Thumb } from '@/components/collectible/thumb';
import { getCollectible } from '@/lib/data/collections';
import { personaFor } from '@/lib/data/personas';
import { formatBsv } from '@/lib/format';
import type { Account, Collectible } from '@/lib/types';
import { cn } from '@/lib/utils';

/**
 * What a swap looks like the moment it goes through.
 *
 * A trade is two piles changing hands, and "2 in, 1 out" is a sentence about
 * that rather than a picture of it. So both sides are drawn: your face and
 * what left, their face and what arrived, and the two halves slide past each
 * other once on the way in — the gesture the transaction just made.
 *
 * Both names link out. The other half of a trade is a person, and the first
 * thing anybody wants after one is to go and see what else they have.
 */

function stack(ids: string[]): Collectible[] {
  return ids.map(getCollectible).filter(Boolean).slice(0, 3) as Collectible[];
}

function Pile({ items, count, tone }: { items: Collectible[]; count: number; tone: 'in' | 'out' }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className="flex -space-x-2.5">
        {items.map((item, i) => (
          // Rounded only where the artwork reaches the corners. A trading
          // card contained in a square box has bars either side, and rounding
          // those is a rounded rectangle drawn around a picture that already
          // has its own shape.
          <Thumb
            key={item.id}
            src={item.thumb}
            width={item.width}
            height={item.height}
            sizes="32px"
            radius="rounded-lg"
            className={cn('size-8 bg-surface-raised ring-2 ring-surface', tone === 'out' && 'opacity-70 saturate-50')}
            style={{ zIndex: items.length - i }}
          />
        ))}
      </span>
      {count > items.length ? (
        <span className="text-[0.7rem] font-semibold text-muted-foreground tabular-nums">+{count - items.length}</span>
      ) : null}
    </span>
  );
}

function Who({ account, side }: { account: Account; side: 'mine' | 'theirs' }) {
  const handle = account.handle.includes('@') ? account.handle.split('@')[0] : account.handle;
  return (
    <Link
      href={`/u/${handle}`}
      className={cn(
        'flex min-w-0 items-center gap-1.5 rounded-full bg-secondary py-1 pr-2.5 pl-1 transition-colors hover:bg-accent',
        side === 'theirs' && 'flex-row-reverse pr-1 pl-2.5',
      )}
    >
      <AccountAvatar account={account} size={22} />
      <span className="min-w-0 overflow-hidden text-[0.72rem] font-semibold text-ellipsis whitespace-nowrap">
        {account.name}
      </span>
    </Link>
  );
}

export function TradeAccepted({
  mine,
  counterparty,
  counterpartyHandle,
  gave,
  got,
  sweetener,
}: {
  mine: Account;
  counterparty: string;
  counterpartyHandle: string;
  /** Ids that left. */
  gave: string[];
  /** Ids that arrived. */
  got: string[];
  /** Positive means they put BSV on top. */
  sweetener: number;
}) {
  const them = personaFor(counterpartyHandle) ?? {
    ...mine,
    id: counterpartyHandle,
    name: counterparty,
    handle: counterpartyHandle,
    avatarItem: undefined,
  };

  return (
    <div className="flex w-full flex-col gap-2.5 rounded-2xl border border-border bg-surface-raised p-3.5 shadow-[0_18px_50px_-20px_rgba(0,0,0,0.7)]">
      <div className="flex items-center gap-2.5">
        <motion.span
          initial={{ scale: 0.4, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 480, damping: 20 }}
          className="flex size-7 shrink-0 items-center justify-center rounded-full bg-brand"
        >
          <Check className="size-4 text-primary-foreground" strokeWidth={3} />
        </motion.span>
        <p className="min-w-0 flex-1 text-[0.92rem] font-bold">Trade accepted</p>
        {sweetener !== 0 ? (
          <p
            className={cn(
              'shrink-0 text-[0.78rem] font-semibold tabular-nums',
              sweetener > 0 ? 'text-positive' : 'text-destructive',
            )}
          >
            {sweetener > 0 ? '+' : '−'}
            {formatBsv(Math.abs(sweetener))} BSV
          </p>
        ) : null}
      </div>

      {/* The halves cross on the way in, which is the shape of the thing that
          just happened. */}
      <div className="flex items-center gap-2">
        <motion.div
          initial={{ opacity: 0, x: 26 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ type: 'spring', stiffness: 240, damping: 24, delay: 0.08 }}
          className="flex min-w-0 flex-1 items-center gap-2"
        >
          <Who account={mine} side="mine" />
          <Pile items={stack(gave)} count={gave.length} tone="out" />
        </motion.div>

        <motion.span
          aria-hidden
          initial={{ rotate: -180, opacity: 0 }}
          animate={{ rotate: 0, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 180, damping: 18, delay: 0.14 }}
          className="flex size-7 shrink-0 items-center justify-center rounded-full bg-accent text-brand-ink"
        >
          <ArrowLeftRight className="size-3.5" />
        </motion.span>

        <motion.div
          initial={{ opacity: 0, x: -26 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ type: 'spring', stiffness: 240, damping: 24, delay: 0.08 }}
          className="flex min-w-0 flex-1 flex-row-reverse items-center gap-2"
        >
          <Who account={them} side="theirs" />
          <Pile items={stack(got)} count={got.length} tone="in" />
        </motion.div>
      </div>
    </div>
  );
}

/**
 * What a swap looks like the moment it is offered.
 *
 * The sibling of `TradeAccepted`, one beat earlier and with the tension still
 * in it: the same two piles, but nothing has crossed yet and the arrow is
 * waiting rather than done. "Swap proposed · waiting on them" was a sentence
 * about the most visual thing in the app, and the screen it was fired from had
 * just shown you both halves as pictures.
 *
 * The halves lean towards each other and stop. Accepted completes the same
 * gesture by letting them pass through, so the two toasts read as one
 * movement interrupted and then finished.
 */
export function TradeProposed({
  mine,
  counterparty,
  counterpartyHandle,
  offered,
  wanted,
  note,
}: {
  mine: Account;
  counterparty: string;
  counterpartyHandle: string;
  /** Ids you put up. */
  offered: string[];
  /** Ids you asked for. */
  wanted: string[];
  note?: string;
}) {
  const them = personaFor(counterpartyHandle) ?? {
    ...mine,
    id: counterpartyHandle,
    name: counterparty,
    handle: counterpartyHandle,
    avatarItem: undefined,
  };

  return (
    <div className="flex w-full flex-col gap-2.5 rounded-2xl border border-border bg-surface-raised p-3.5 shadow-[0_18px_50px_-20px_rgba(0,0,0,0.7)]">
      <div className="flex items-center gap-2.5">
        <motion.span
          initial={{ scale: 0.4, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 480, damping: 20 }}
          className="flex size-7 shrink-0 items-center justify-center rounded-full bg-accent text-brand-ink"
        >
          <ArrowLeftRight className="size-3.5" />
        </motion.span>
        <p className="min-w-0 flex-1 text-[0.92rem] font-bold">Swap proposed</p>
        <p className="shrink-0 text-[0.74rem] font-semibold text-muted-foreground">Waiting on {counterparty}</p>
      </div>

      {/* Leaning in and stopping. Nothing has moved yet, and a toast that
          animates the exchange is a toast claiming it happened. */}
      <div className="flex items-center gap-2">
        <motion.div
          initial={{ opacity: 0, x: 14 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ type: 'spring', stiffness: 240, damping: 26, delay: 0.08 }}
          className="flex min-w-0 flex-1 items-center gap-2"
        >
          <Who account={mine} side="mine" />
          <Pile items={stack(offered)} count={offered.length} tone="out" />
        </motion.div>

        <motion.span
          aria-hidden
          initial={{ opacity: 0, scale: 0.6 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: 'spring', stiffness: 300, damping: 20, delay: 0.16 }}
          className="flex size-7 shrink-0 items-center justify-center rounded-full bg-secondary text-muted-foreground"
        >
          <Hourglass className="size-3.5" />
        </motion.span>

        <motion.div
          initial={{ opacity: 0, x: -14 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ type: 'spring', stiffness: 240, damping: 26, delay: 0.08 }}
          className="flex min-w-0 flex-1 flex-row-reverse items-center gap-2"
        >
          <Who account={them} side="theirs" />
          <Pile items={stack(wanted)} count={wanted.length} tone="in" />
        </motion.div>
      </div>

      {note ? <p className="line-clamp-2 text-[0.74rem] text-pretty text-muted-foreground">{note}</p> : null}
    </div>
  );
}
