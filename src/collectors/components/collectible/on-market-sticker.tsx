'use client';

import { Tag } from 'lucide-react';
import { useMoney } from '@/lib/use-money';
import { cn } from '@/lib/utils';

/**
 * Stuck on the corner of a card that is for sale.
 *
 * A sticker rather than a chip: a price on a collectible is something somebody
 * put there, and it should look applied to the card rather than printed on it.
 * Hence the tilt and the shadow under it — a flat badge in the same corner
 * reads as part of the artwork, which is the one thing it must not.
 *
 * Carries the price, because "for sale" without a number is half a fact.
 */
export function OnMarketSticker({
  price,
  mine = false,
  className,
}: {
  price: number;
  /** Yours, rather than somebody else's — "asking" rather than "for sale". */
  mine?: boolean;
  className?: string;
}) {
  const money = useMoney();
  return (
    <span
      className={cn(
        'flex -rotate-6 flex-col items-center justify-center rounded-full px-2 text-center shadow-[0_8px_20px_-6px_rgba(16,148,100,0.9)] ring-2 ring-white/25',
        'size-[4.1rem] text-primary-foreground',
        className,
      )}
      style={{ backgroundImage: 'var(--brand-gradient)' }}
    >
      {/* Up a touch. Three stacked lines centred in a circle put the glyph
          on the optical centre rather than above it, and a sticker reads as a
          sticker when the mark sits in the dome. */}
      <Tag className="-mt-0.5 size-3 opacity-70" aria-hidden />
      <span className="mt-0.5 text-[0.68rem] leading-none font-bold tabular-nums">
        {money.price(price, { compact: true })}
      </span>
      <span className="mt-0.5 text-[0.5rem] leading-none font-bold tracking-wide uppercase opacity-75">
        {mine ? 'Asking' : 'For sale'}
      </span>
    </span>
  );
}
