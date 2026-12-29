'use client';

import { useState } from 'react';
import Image from '@/image';
import { toast } from 'sonner';
import { Tag, X } from 'lucide-react';
import { Range } from '@/components/ui/range';
import { ListedToast } from '@/components/market/listed-toast';
import { MoneyRows, VsMark } from '@/components/market/trade-rows';
import { Tint } from '@/components/tint';
import { BottomSheet } from '@/components/ui/bottom-sheet';
import { Button } from '@/components/ui/button';
import { getCollection } from '@/lib/data/collections';
import { quote } from '@/lib/data/fees';
import { askingPrice, marketStats, usd } from '@/lib/data/market';
import { formatBsv, formatPercent, formatUsd } from '@/lib/format';
import { useApp, useDeckListings } from '@/lib/stores/app-store';
import type { Collectible } from '@/lib/types';
import { cn } from '@/lib/utils';

/**
 * Putting something up for sale.
 *
 * The price is dragged against a mark rather than typed into a box, because the
 * decision a seller is making is relative — sell it now, sell it at what it is
 * worth, or ask for more — and an absolute figure means nothing on its own.
 *
 * The mark is the item's own estimate, not the set floor. In a rarity-tiered
 * collection the floor is whatever the most common card is going for, so
 * pricing the rarest one against it reports "1279% over floor" and tells
 * nobody anything. The floor still appears, as the one number a seller wants
 * beside their own: what it currently costs to buy into this set at all.
 *
 * The same sheet changes a price and takes a listing down, because they are
 * the same decision reconsidered. A seller who wants out has one button, in
 * the one place they went to put a number on it.
 */

/**
 * Three positions relative to the estimate, named by the number rather than by
 * the mood. "Premium" is a feeling; "+5%" is a decision you can check against
 * the figure above it a second later.
 */
const PRESETS = [
  { label: '−5%', mult: 0.95 },
  { label: 'Estimate', mult: 1 },
  { label: '+5%', mult: 1.05 },
] as const;

export function ListSheet({
  item,
  open,
  onOpenChange,
}: {
  item: Collectible | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const listItem = useApp((s) => s.listItem);
  const cancelListing = useApp((s) => s.cancelListing);
  const myListings = useDeckListings();
  const [price, setPrice] = useState<number | null>(null);

  if (!item) return null;
  // Already up: the slider starts where the seller left it, not at the
  // estimate, so opening this to check a price does not silently move it.
  const mine = myListings.find((l) => l.collectibleId === item.id);
  const collection = getCollection(item.collection);
  const stats = marketStats(item.collection);
  const estimate = askingPrice(item);
  const asking = price ?? mine?.price ?? estimate;
  const breakdown = quote(asking, item.collection);

  // A fifth of the estimate to three times it: wide enough for a fire sale or a
  // chancer, narrow enough that every position on the track is a price somebody
  // might actually ask.
  const min = estimate * 0.2;
  const max = estimate * 3;

  function submit() {
    listItem(item!.id, asking);
    onOpenChange(false);
    toast.custom(() => <ListedToast item={item!} price={asking} changed={Boolean(mine)} />, { duration: 5600 });
    window.setTimeout(() => setPrice(null), 220);
  }

  function takeDown() {
    if (!mine) return;
    cancelListing(mine.id);
    onOpenChange(false);
    toast.success('Taken down', {
      description: `${item!.shortName} is no longer for sale.`,
    });
    window.setTimeout(() => setPrice(null), 220);
  }

  return (
    <BottomSheet
      open={open}
      onOpenChange={onOpenChange}
      title={mine ? 'Change your asking price' : 'List for sale'}
      description={collection?.name}
    >
      <Tint stops={item.palette.stops} intensity={0.9}>
        <div className="flex flex-col gap-4">
          <div className="rounded-[1.4rem] bg-[var(--tint-raised)] p-4 text-center">
            <span className="relative mx-auto mb-3 block size-20 overflow-hidden rounded-2xl">
              <Image src={item.thumb} alt="" fill sizes="80px" className="object-cover" />
            </span>
            <p className="text-[0.66rem] font-medium tracking-wide text-[var(--tint-muted-foreground)] uppercase">
              Asking
            </p>
            <p className="text-display mt-1 text-[2.3rem] leading-none tabular-nums">
              {formatBsv(asking)}
              <span className="ml-1.5 text-[1rem] font-semibold text-[var(--tint-muted-foreground)]">BSV</span>
            </p>
            <p className="mt-1 text-[0.85rem] text-[var(--tint-muted-foreground)] tabular-nums">
              {formatUsd(usd(asking))} · <VsMark price={asking} reference={estimate} />
            </p>

            <Range
              min={min}
              max={max}
              step={(max - min) / 400}
              value={asking}
              onChange={setPrice}
              label="Asking price"
              className="mt-5"
            />
            <div className="mt-1 flex justify-between text-[0.68rem] text-[var(--tint-muted-foreground)] tabular-nums">
              <span>{formatBsv(min)}</span>
              <span>Estimate {formatBsv(estimate)}</span>
              <span>{formatBsv(max)}</span>
            </div>
          </div>

          <p className="-mt-1 px-1 text-center text-[0.72rem] text-pretty text-muted-foreground tabular-nums">
            Cheapest in {collection?.name ?? 'this set'} right now: {formatBsv(stats.floor)} BSV
          </p>

          <div className="flex gap-2">
            {PRESETS.map((preset) => {
              const value = estimate * preset.mult;
              const active = Math.abs(asking - value) / value < 0.01;
              return (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => setPrice(value)}
                  className={cn(
                    'h-10 flex-1 rounded-full text-[0.78rem] font-semibold transition-colors',
                    active
                      ? 'bg-brand text-primary-foreground'
                      : 'bg-surface text-muted-foreground hover:text-foreground',
                  )}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          <MoneyRows
            rows={[
              { label: 'Asking', value: breakdown.price },
              {
                label: 'Creator royalty',
                hint: formatPercent(breakdown.royaltyRate, { sign: false }),
                value: -breakdown.royalty,
              },
              { label: 'Marketplace fee', hint: '1%', value: -breakdown.marketFee },
              { label: 'Network fee', value: -breakdown.networkFee, display: 'Under a cent', muted: true },
            ]}
            total={{ label: 'You receive', value: breakdown.proceeds, tone: 'receive' }}
          />

          <Button variant="brand" size="xl" className="w-full" onClick={submit}>
            <Tag className="size-4" />
            {mine ? 'Ask' : 'List at'} {formatBsv(asking)} BSV
          </Button>
          {mine ? (
            <Button
              variant="ghost"
              size="xl"
              className="w-full text-destructive hover:text-destructive"
              onClick={takeDown}
            >
              <X className="size-4" />
              Take it off the market
            </Button>
          ) : null}
          <p className="text-center text-[0.72rem] text-pretty text-muted-foreground">
            Nothing moves until somebody buys it. Take it down again whenever you like. It never leaves your deck until
            it sells.
          </p>
        </div>
      </Tint>
    </BottomSheet>
  );
}
