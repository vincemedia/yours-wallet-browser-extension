'use client';

import { Avatar } from '@/components/avatar';
import { Button } from '@/components/ui/button';
import { usd } from '@/lib/data/market';
import { formatBsv, formatPercent, formatUsd, timeAgo } from '@/lib/format';
import type { Offer } from '@/lib/types';
import { cn } from '@/lib/utils';

/**
 * Bids, ranked by how close they come to the floor.
 *
 * Every row carries the one number that decides whether to take it — the gap to
 * floor — and a Sell button that only exists when you actually hold something
 * to sell into it. A collection-wide offer is the fastest exit in the market,
 * so it is one tap from here and not three screens away.
 */
export function OfferList({
  offers,
  reference,
  referenceLabel = 'floor',
  canSell,
  onSell,
  className,
}: {
  offers: Offer[];
  /**
   * What the gap is measured against. A collection-wide offer is judged
   * against the floor; a bid on one item is judged against that item's asking
   * price, and quoting it against the floor is how a perfectly ordinary bid
   * reports itself as four hundred per cent above.
   */
  reference: number;
  referenceLabel?: string;
  /** Shows the instant-sell action — only true when you hold a qualifying item. */
  canSell?: boolean;
  onSell?: (offer: Offer) => void;
  className?: string;
}) {
  if (!offers.length) {
    return (
      <p className="rounded-2xl bg-[var(--tint-surface)] p-4 text-center text-sm text-pretty text-[var(--tint-muted-foreground)]">
        No offers yet.
      </p>
    );
  }

  return (
    <ul className={cn('flex flex-col gap-1.5', className)}>
      {offers.map((offer) => {
        const gap = offer.price / reference - 1;
        return (
          <li key={offer.id} className="flex items-center gap-3 rounded-2xl bg-[var(--tint-surface)] p-2.5">
            <Avatar seed={offer.fromHandle} size={34} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[0.88rem] leading-tight font-semibold">
                {formatBsv(offer.price)} BSV
                <span className="ml-1.5 text-[0.74rem] font-normal text-[var(--tint-muted-foreground)]">
                  {formatUsd(usd(offer.price))}
                </span>
              </p>
              <p className="truncate text-[0.72rem] text-[var(--tint-muted-foreground)]">
                {offer.from} @{offer.fromHandle} · {timeAgo(offer.madeAt)}
              </p>
            </div>
            <div className="shrink-0 text-right">
              <p
                className={cn(
                  'text-[0.74rem] font-semibold tabular-nums',
                  gap >= 0 ? 'text-positive' : 'text-[var(--tint-muted-foreground)]',
                )}
              >
                {formatPercent(gap, { sign: false })}
                <span className="ml-0.5 block text-[0.66rem] font-normal opacity-70">
                  {gap >= 0 ? 'over' : 'under'} {referenceLabel}
                </span>
              </p>
            </div>
            {canSell ? (
              <Button
                variant="tint"
                size="sm"
                className="h-9 shrink-0 rounded-full px-3.5"
                onClick={() => onSell?.(offer)}
              >
                Sell
              </Button>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}
