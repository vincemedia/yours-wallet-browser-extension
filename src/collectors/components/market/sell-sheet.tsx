'use client';

import { useState } from 'react';
import Image from '@/image';
import { AnimatePresence, motion } from 'motion/react';
import { Check, Zap } from 'lucide-react';
import { AnimatedMark } from '@/components/brand/animated-mark';
import { Thumb } from '@/components/collectible/thumb';
import { Avatar } from '@/components/avatar';
import { MoneyRows, VsMark } from '@/components/market/trade-rows';
import { Tint } from '@/components/tint';
import { BottomSheet } from '@/components/ui/bottom-sheet';
import { Button } from '@/components/ui/button';
import { getCollectible, getCollection } from '@/lib/data/collections';
import { quote } from '@/lib/data/fees';
import { askingPrice, usd } from '@/lib/data/market';
import { formatBsv, formatPercent, formatUsd, timeAgo } from '@/lib/format';
import { useApp } from '@/lib/stores/app-store';
import { useAccount } from '@/lib/use-account';
import type { Collectible, Offer } from '@/lib/types';
import { cn } from '@/lib/utils';

type Stage = 'pick' | 'settling' | 'done';

/**
 * Selling into a standing offer.
 *
 * A collection-wide bid is for *any* item in the set, so the first decision is
 * which one to give up — and that is a decision about artwork, not about a
 * dropdown. The candidates are shown as pictures, sorted cheapest first, since
 * the sane move is to fill a bid with the least valuable thing that satisfies
 * it. An item-specific offer skips the step entirely.
 */
export function SellSheet({
  offer,
  open,
  onOpenChange,
}: {
  offer: Offer | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const account = useAccount();
  const sell = useApp((s) => s.sell);
  const [stage, setStage] = useState<Stage>('pick');
  const [chosenId, setChosen] = useState<string | null>(null);

  if (!offer) return null;
  const collection = getCollection(offer.collection);

  const candidates = (
    offer.scope === 'item' && offer.collectibleId
      ? [getCollectible(offer.collectibleId)].filter(Boolean)
      : (collection?.items.filter((i) => account.ownedIds.has(i.id)) ?? [])
  ) as Collectible[];
  const sorted = [...candidates].sort((a, b) => askingPrice(a) - askingPrice(b));

  const chosen = sorted.find((i) => i.id === chosenId) ?? sorted[0];
  const breakdown = quote(offer.price, offer.collection);
  // A collection bid pays the same whichever card fills it, so filling it with
  // a dear one is simply a worse trade. Worth saying once, quietly.
  const cheapest = sorted[0];
  const overpaying =
    chosen && cheapest && chosen.id !== cheapest.id ? askingPrice(chosen) > askingPrice(cheapest) * 1.15 : false;

  function confirm() {
    if (!chosen) return;
    setStage('settling');
    window.setTimeout(() => {
      sell(account.id, { collectibleId: chosen.id, proceeds: breakdown.proceeds });
      setStage('done');
    }, 1000);
  }

  function close(next: boolean) {
    if (stage === 'settling') return;
    onOpenChange(next);
    if (!next) {
      window.setTimeout(() => {
        setStage('pick');
        setChosen(null);
      }, 220);
    }
  }

  return (
    <BottomSheet
      open={open}
      onOpenChange={close}
      title={stage === 'done' ? 'Sold' : 'Sell into offer'}
      description={stage === 'pick' ? collection?.name : undefined}
    >
      <Tint stops={chosen?.palette.stops ?? collection?.palette.stops} intensity={0.9}>
        <AnimatePresence mode="wait">
          {stage === 'settling' ? (
            <motion.div
              key="settling"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center gap-4 py-12"
            >
              <AnimatedMark className="h-16" cycle="1.6s" id="selling-grow" label="Selling" />
              <p className="text-sm text-muted-foreground">Transferring and settling…</p>
            </motion.div>
          ) : stage === 'done' ? (
            <motion.div
              key="done"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex flex-col items-center gap-4 py-6 text-center"
            >
              {/* The thing that left, with the tick on it rather than instead
                  of it. A green circle on its own confirms that something
                  happened; the card confirms what. */}
              <motion.span
                initial={{ scale: 0.6, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 420, damping: 22 }}
                className="relative"
              >
                {chosen ? (
                  <Thumb
                    src={chosen.thumb}
                    width={chosen.width}
                    height={chosen.height}
                    sizes="88px"
                    radius="rounded-2xl"
                    className="size-[5.5rem] bg-[var(--tint-raised)]"
                  />
                ) : (
                  <span className="flex size-[5.5rem] items-center justify-center rounded-2xl bg-brand" />
                )}
                <motion.span
                  initial={{ scale: 0.3, opacity: 0 }}
                  animate={{ scale: [0.3, 1.18, 1], opacity: 1 }}
                  transition={{ duration: 0.5, delay: 0.18, ease: 'easeOut' }}
                  className="absolute -right-1.5 -bottom-1.5 grid size-7 place-items-center rounded-full bg-brand ring-4 ring-[var(--tint-bg)]"
                >
                  <Check className="size-4 text-primary-foreground" strokeWidth={3} />
                </motion.span>
              </motion.span>
              <div>
                <p className="text-display text-[1.4rem] text-balance">{formatBsv(breakdown.proceeds)} BSV</p>
                <p className="mt-1 text-[0.85rem] text-pretty text-muted-foreground">
                  {chosen?.shortName} went to {offer.from}. {formatUsd(usd(breakdown.proceeds))} landed in{' '}
                  {account.name}.
                </p>
              </div>
              <Button variant="brand" size="xl" className="mt-1 w-full" onClick={() => close(false)}>
                Done
              </Button>
            </motion.div>
          ) : (
            <motion.div
              key="pick"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col gap-4"
            >
              <div className="flex items-center gap-3 rounded-2xl bg-[var(--tint-raised)] p-3">
                <Avatar seed={offer.fromHandle} size={38} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[0.92rem] leading-tight font-semibold text-[var(--tint-foreground)]">
                    {offer.from} bids {formatBsv(offer.price)} BSV
                  </p>
                  <p className="truncate text-[0.74rem] text-[var(--tint-muted-foreground)]">
                    @{offer.fromHandle} · {timeAgo(offer.madeAt)}
                    {chosen ? (
                      <>
                        {' · '}
                        <VsMark price={offer.price} reference={askingPrice(chosen)} />
                      </>
                    ) : null}
                  </p>
                </div>
              </div>

              {sorted.length === 0 ? (
                <p className="rounded-2xl bg-surface p-5 text-center text-sm text-pretty text-muted-foreground">
                  You do not hold anything from this set, so there is nothing to sell into this offer.
                </p>
              ) : offer.scope === 'collection' && sorted.length > 1 ? (
                <div>
                  <p className="mb-2 px-0.5 text-[0.78rem] font-medium text-muted-foreground">
                    Which one goes? Cheapest first.
                  </p>
                  <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
                    {sorted.map((candidate) => {
                      const active = candidate.id === chosen?.id;
                      return (
                        <button
                          key={candidate.id}
                          type="button"
                          onClick={() => setChosen(candidate.id)}
                          className="w-20 shrink-0 text-left"
                        >
                          <span
                            className={cn(
                              'relative block aspect-square overflow-hidden rounded-xl ring-2 transition-colors',
                              active ? 'ring-[var(--brand-mint)]' : 'ring-transparent',
                            )}
                          >
                            <Image
                              src={candidate.thumb}
                              alt={candidate.name}
                              fill
                              sizes="80px"
                              className={cn('object-cover', !active && 'opacity-70')}
                            />
                          </span>
                          <span className="mt-1 block truncate text-[0.68rem] font-medium tabular-nums">
                            {formatBsv(askingPrice(candidate))}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : null}

              {chosen ? (
                <>
                  <p className="px-0.5 text-[0.8rem] text-pretty text-muted-foreground">
                    Giving up <span className="font-semibold text-foreground">{chosen.shortName}</span>, worth about{' '}
                    {formatBsv(askingPrice(chosen))} BSV at the current ask.
                  </p>

                  {overpaying ? (
                    <p className="rounded-2xl bg-destructive/10 px-3.5 py-2.5 text-[0.78rem] text-pretty text-destructive">
                      The offer pays the same whichever one you give up. {cheapest.shortName} fills it and is worth{' '}
                      {formatBsv(askingPrice(chosen) - askingPrice(cheapest))} BSV less.
                    </p>
                  ) : null}

                  <MoneyRows
                    rows={[
                      { label: 'Their offer', value: breakdown.price },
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

                  <Button variant="brand" size="xl" className="w-full" onClick={confirm}>
                    <Zap className="size-4" />
                    Sell now for {formatBsv(breakdown.proceeds)} BSV
                  </Button>
                </>
              ) : null}
            </motion.div>
          )}
        </AnimatePresence>
      </Tint>
    </BottomSheet>
  );
}
