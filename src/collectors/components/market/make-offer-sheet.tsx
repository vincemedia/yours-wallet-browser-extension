'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { Range } from '@/components/ui/range';
import { BottomSheet } from '@/components/ui/bottom-sheet';
import { Button } from '@/components/ui/button';
import { usd } from '@/lib/data/market';
import { formatBsv, formatPercent, formatUsd } from '@/lib/format';
import { useApp } from '@/lib/stores/app-store';
import { cn } from '@/lib/utils';

/**
 * Making a bid.
 *
 * The input is a percentage of a baseline rather than an amount, because that
 * is how the decision is actually made — "I'll go twenty under" — and because
 * an absolute number means nothing without something beside it. The BSV and
 * dollar figures update underneath so nothing is hidden.
 *
 * Which baseline matters more than it looks. A set's floor prices the cheapest
 * thing in it, so offering "20% below floor" on the rarest card in the set is
 * not a low offer, it is an insult with a slider attached. An offer on one
 * item is quoted against that item's own estimate; the floor is kept for the
 * collection-wide bid, where any holder can sell in and the cheapest one is
 * exactly who will.
 */

const PRESETS = [-0.1, -0.2, -0.3, -0.5] as const;

export function MakeOfferSheet({
  open,
  onOpenChange,
  collection,
  collectibleId,
  floor,
  estimate,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  collection: string;
  /** Omit for a collection-wide offer on any item in the set. */
  collectibleId?: string;
  floor: number;
  /** What this one item is reckoned to be worth. Required for an item offer. */
  estimate?: number;
}) {
  const makeOffer = useApp((s) => s.makeOffer);
  const [gap, setGap] = useState(-0.2);
  // One item is quoted against itself; the whole set against its floor.
  const against = collectibleId && estimate ? estimate : floor;
  const label = collectibleId && estimate ? 'estimate' : 'floor';
  const price = against * (1 + gap);

  function submit() {
    makeOffer({ collection, collectibleId, price });
    onOpenChange(false);
    toast.success('Offer placed', {
      description: `${formatBsv(price)} BSV · ${formatPercent(gap, { sign: false })} below ${label}`,
    });
  }

  return (
    <BottomSheet
      open={open}
      onOpenChange={onOpenChange}
      title={collectibleId ? 'Make an offer' : 'Offer on any item'}
      description={
        collectibleId
          ? 'If the holder takes it, the collectible moves straight into this account.'
          : 'Any holder in this collection can sell into your offer instantly.'
      }
    >
      <div className="rounded-[1.4rem] bg-surface p-4 text-center">
        <p className="text-[0.66rem] font-medium tracking-wide text-muted-foreground uppercase">Your offer</p>
        <p className="text-display mt-1 text-[2.4rem] leading-none tabular-nums">
          {formatBsv(price)}
          <span className="ml-1.5 text-[1rem] font-semibold text-muted-foreground">BSV</span>
        </p>
        <p className="mt-1 text-[0.85rem] text-muted-foreground tabular-nums">
          {formatUsd(usd(price))} · {formatPercent(gap, { sign: false })} below {label}
        </p>

        <Range
          min={-0.9}
          max={0.1}
          step={0.01}
          value={gap}
          onChange={setGap}
          label={`Offer as a share of the ${label}`}
          className="mt-5"
        />
        <div className="mt-1 flex justify-between text-[0.68rem] text-muted-foreground tabular-nums">
          <span>90% below</span>
          <span>
            {label === 'floor' ? 'Floor' : 'Estimate'} {formatBsv(against)}
          </span>
          <span>10% above</span>
        </div>
      </div>

      <div className="flex gap-2">
        {PRESETS.map((preset) => (
          <button
            key={preset}
            type="button"
            onClick={() => setGap(preset)}
            className={cn(
              'h-10 flex-1 rounded-full text-[0.82rem] font-semibold transition-colors tabular-nums',
              Math.abs(gap - preset) < 0.005
                ? 'bg-brand text-primary-foreground'
                : 'bg-surface text-muted-foreground hover:text-foreground',
            )}
          >
            {formatPercent(preset, { sign: false })} off
          </button>
        ))}
      </div>

      <Button variant="brand" size="xl" className="w-full" onClick={submit}>
        Place offer
      </Button>
    </BottomSheet>
  );
}
