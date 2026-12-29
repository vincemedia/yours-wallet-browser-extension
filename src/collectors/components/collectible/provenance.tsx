'use client';

import Link from '@/link';
import { ArrowDownLeft, Check, Hammer, Tag, Ticket } from 'lucide-react';
import { getCollection } from '@/lib/data/collections';
import { handleOf } from '@/lib/data/personas';
import { formatBsv, formatDate } from '@/lib/format';
import { historyFor } from '@/lib/provenance';
import type { Collectible } from '@/lib/types';

/**
 * Where this one has been.
 *
 * Provenance is the premium touch on a collectible: a chain of custody with a
 * mint at the bottom of it is the difference between owning a picture and
 * owning a thing with a history. Generated per item and stable, so the story
 * does not change between visits.
 */

/**
 * Who has it now.
 *
 * The last hand it changed into, which the history already knows — the whole
 * point of keeping a chain of custody in order is that the end of it is a
 * fact rather than a second guess. A card nobody has traded is still held by
 * whoever minted it, so an unsold one falls back to its issuer.
 */
export function ownerOf(item: Collectible, owned: boolean): { name: string; you: boolean } {
  const sale = historyFor(item, owned).find((e) => e.kind === 'sale');
  if (sale?.who) return { name: sale.who, you: sale.who === 'You' };
  return { name: item.issuer ?? getCollection(item.collection)?.name ?? 'Unknown', you: false };
}

const ICONS = {
  mint: Hammer,
  sale: ArrowDownLeft,
  transfer: ArrowDownLeft,
  list: Tag,
  redeem: Ticket,
} as const;

const LABELS = {
  mint: 'Minted',
  sale: 'Acquired by',
  transfer: 'Transferred to',
  list: 'Listed',
  redeem: 'Redeemed at',
} as const;

export function ProvenanceList({ item, owned }: { item: Collectible; owned: boolean }) {
  const events = historyFor(item, owned);

  return (
    <ol className="relative flex flex-col">
      {events.map((event, i) => {
        const Icon = ICONS[event.kind];
        const last = i === events.length - 1;
        return (
          <li key={`${event.kind}-${event.at}-${i}`} className="relative flex gap-3 pb-3 last:pb-0">
            {/* the thread connecting the hops */}
            {!last ? (
              <span aria-hidden className="absolute top-9 bottom-0 left-[1.1rem] w-px bg-[var(--tint-border)]" />
            ) : null}
            <span className="relative z-10 flex size-9 shrink-0 items-center justify-center rounded-full bg-[var(--tint-surface)]">
              {event.who === 'You' ? (
                <Check className="size-4 text-brand-ink" />
              ) : (
                <Icon className="size-4 text-[var(--tint-muted-foreground)]" />
              )}
            </span>
            <div className="min-w-0 flex-1 pt-1">
              {/* A history of who has held a thing is only interesting if you
                  can go and look at them. */}
              <p className="truncate text-[0.88rem] font-semibold">
                {LABELS[event.kind]}
                {event.who ? ' ' : ''}
                {event.who && handleOf(event.who) ? (
                  <Link
                    href={`/u/${handleOf(event.who)}`}
                    className="underline decoration-[var(--tint-border)] underline-offset-2 transition-colors hover:decoration-current"
                  >
                    {event.who}
                  </Link>
                ) : (
                  event.who
                )}
              </p>
              <p className="text-[0.74rem] text-[var(--tint-muted-foreground)] tabular-nums">
                {formatDate(event.at)}
                {event.price ? ` · ${formatBsv(event.price)} BSV` : ''}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
