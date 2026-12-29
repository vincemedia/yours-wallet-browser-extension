'use client';

import { useState } from 'react';
import Image from '@/image';
import { toast } from 'sonner';
import { Check, Heart, ShoppingBag } from 'lucide-react';
import { RarityDot } from '@/components/collectible/trait-mark';
import { MoneyRows } from '@/components/market/trade-rows';
import { Range } from '@/components/ui/range';
import { BottomSheet } from '@/components/ui/bottom-sheet';
import { Button } from '@/components/ui/button';
import { quote, tipRow } from '@/lib/data/fees';
import { askingPrice, isListed, usd } from '@/lib/data/market';
import { formatBsv, formatUsd } from '@/lib/format';
import { useApp } from '@/lib/stores/app-store';
import { useAccount } from '@/lib/use-account';
import type { Collectible, Collection } from '@/lib/types';
import { cn } from '@/lib/utils';

/**
 * Finishing a set.
 *
 * The app has always shown you the hole — faded tiles, "22 of 137", a ring on
 * every row — and then handed you one card at a time, which is the slowest
 * possible way to answer the only question a collector is actually asking.
 * This answers it as one act: here is every gap, here is what each one costs
 * right now, take the ones you want.
 *
 * The budget is the whole interaction. Nobody picks fourteen cards off a list
 * by reading fourteen prices; they decide what they will spend and let the
 * list sort itself out. So the slider selects, and the checkboxes are for
 * disagreeing with it.
 *
 * Gaps nobody is selling cannot be bought, so they are offered to the want
 * list instead — the one honest thing to do with a card that is not for sale.
 */
export function FillGapsSheet({
  open,
  onOpenChange,
  collection,
  missing,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  collection: Collection;
  /** Everything in the set this deck does not hold. */
  missing: Collectible[];
}) {
  const account = useAccount();
  const acquire = useApp((s) => s.acquire);
  const want = useApp((s) => s.want);
  const tipping = useApp((s) => s.roundUp);

  const forSale = missing.filter(isListed).sort((a, b) => askingPrice(a) - askingPrice(b));
  // Why this set can be finished at all: there is more than one of each.
  const editions = collection.items[0]?.editions ?? 1;

  const cheapest = forSale.length ? askingPrice(forSale[0]) : 0;
  const everything = forSale.reduce((sum, i) => sum + askingPrice(i), 0);

  // Starts at a quarter of the way up, which is a basket rather than a bill.
  const [budget, setBudget] = useState<number | null>(null);
  const cap = budget ?? Math.min(everything, Math.max(cheapest, everything * 0.25));
  const [dropped, setDropped] = useState<string[]>([]);

  // What the budget reaches, cheapest first, minus anything unticked.
  const affordable: Collectible[] = [];
  let running = 0;
  for (const item of forSale) {
    const price = askingPrice(item);
    if (running + price > cap) break;
    running += price;
    affordable.push(item);
  }
  const picked = affordable.filter((i) => !dropped.includes(i.id));
  const total = picked.reduce((sum, i) => sum + askingPrice(i), 0);
  const breakdown = quote(total, collection.slug, tipping);

  function buy() {
    if (!picked.length) return;
    acquire(
      account.id,
      picked.map((i) => i.id),
    );
    onOpenChange(false);
    toast.success(`${picked.length} filled in`, {
      description: `${collection.name} · ${formatBsv(total)} BSV`,
    });
  }

  function chase() {
    const rest = missing.filter((i) => !picked.includes(i));
    if (!rest.length) return;
    want(
      account.id,
      rest.map((i) => i.id),
    );
    toast.success(`${rest.length} on your want list`, {
      description: 'Holders see what you are after, and can offer.',
    });
  }

  return (
    <BottomSheet
      open={open}
      onOpenChange={onOpenChange}
      title="Fill the gaps"
      description={
        editions > 1
          ? `${missing.length} missing from ${collection.name} · ${editions} of each were issued`
          : `${missing.length} missing from ${collection.name}`
      }
      className="h-[88dvh]"
      bodyClassName="pb-0"
    >
      {forSale.length ? (
        <>
          <div className="rounded-[1.4rem] bg-surface-raised p-4">
            <p className="text-[0.66rem] font-medium tracking-wide text-muted-foreground uppercase">Spend up to</p>
            <p className="text-display mt-1 text-[2rem] leading-none tabular-nums">
              {formatBsv(cap)}
              <span className="ml-1.5 text-[0.95rem] font-semibold text-muted-foreground">BSV</span>
            </p>
            <Range
              min={cheapest}
              max={everything}
              step={Math.max(0.0001, (everything - cheapest) / 400)}
              value={cap}
              onChange={(v) => {
                setBudget(v);
                setDropped([]);
              }}
              label="Budget"
              className="mt-4"
            />
            <div className="mt-1 flex justify-between text-[0.68rem] text-muted-foreground tabular-nums">
              <span>One card</span>
              <span>
                {picked.length} of {forSale.length} for sale
              </span>
              <span>All of them</span>
            </div>
          </div>

          <ul className="flex flex-col gap-1.5">
            {forSale.map((item) => {
              const reached = affordable.includes(item);
              const on = picked.includes(item);
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() =>
                      setDropped((d) => (d.includes(item.id) ? d.filter((x) => x !== item.id) : [...d, item.id]))
                    }
                    disabled={!reached}
                    aria-pressed={on}
                    className={cn(
                      'flex w-full items-center gap-3 rounded-2xl p-2.5 pr-4 text-left transition-colors',
                      on ? 'bg-accent' : 'bg-surface',
                      !reached && 'opacity-45',
                    )}
                  >
                    <Image
                      src={item.thumb}
                      alt=""
                      width={item.width}
                      height={item.height}
                      sizes="56px"
                      className="h-11 w-auto max-w-14 shrink-0 rounded-lg object-contain"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[0.9rem] leading-tight font-semibold">{item.shortName}</span>
                      <span className="mt-0.5 flex items-center gap-1.5 text-[0.7rem] text-muted-foreground">
                        {item.rarityLabel && !collection.uniformRarity ? (
                          <RarityDot label={item.rarityLabel} className="size-4 shrink-0" />
                        ) : null}
                        <span className="truncate">{item.rarityLabel ?? `Rank ${item.rank}`}</span>
                      </span>
                    </span>
                    <span className="shrink-0 text-right text-[0.86rem] font-bold tabular-nums">
                      {formatBsv(askingPrice(item))}
                    </span>
                    <span
                      className={cn(
                        'flex size-6 shrink-0 items-center justify-center rounded-full',
                        on ? 'bg-brand text-primary-foreground' : 'bg-secondary',
                      )}
                    >
                      {on ? <Check className="size-3.5" /> : null}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>

          <MoneyRows
            rows={[
              { label: `${picked.length} cards`, value: -breakdown.price },
              { label: 'Marketplace fee', hint: '1%', value: -breakdown.marketFee },
              {
                label: 'Network fee',
                value: -breakdown.networkFee,
                display: 'Under a cent',
                muted: true,
              },
              ...(breakdown.tip ? [tipRow(breakdown.tip)] : []),
            ]}
            total={{
              label: 'You pay',
              value: total + breakdown.marketFee + breakdown.tip,
              tone: 'spend',
            }}
          />
        </>
      ) : (
        <p className="px-1 py-6 text-center text-[0.88rem] text-pretty text-muted-foreground">
          None of the {missing.length} you are missing are for sale right now. Put them on your want list and whoever
          holds them can come to you.
        </p>
      )}

      <div className="sticky bottom-0 -mx-4 flex flex-col gap-2 bg-popover px-4 pt-3 pb-[max(2.5rem,env(safe-area-inset-bottom))]">
        {forSale.length ? (
          <Button variant="brand" size="xl" className="w-full" disabled={!picked.length} onClick={buy}>
            <ShoppingBag className="size-4" />
            {picked.length ? `Fill ${picked.length} for ${formatBsv(total)} BSV` : 'Nothing selected'}
          </Button>
        ) : null}
        <Button variant="secondary" size="xl" className="w-full" onClick={chase}>
          <Heart className="size-4" />
          Want the other {missing.length - picked.length}
        </Button>
        {picked.length ? (
          <p className="pb-1 text-center text-[0.72rem] text-muted-foreground tabular-nums">
            {formatUsd(usd(total))} · leaves you {missing.length - picked.length} short of the set
          </p>
        ) : null}
      </div>
    </BottomSheet>
  );
}
