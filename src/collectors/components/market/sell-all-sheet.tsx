'use client';

import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, Zap } from 'lucide-react';
import { AnimatedMark } from '@/components/brand/animated-mark';
import { Thumb } from '@/components/collectible/thumb';
import { MoneyRows } from '@/components/market/trade-rows';
import { Tint } from '@/components/tint';
import { BottomSheet } from '@/components/ui/bottom-sheet';
import { Button } from '@/components/ui/button';
import { quote } from '@/lib/data/fees';
import { usd } from '@/lib/data/market';
import { formatBsv, formatUsd } from '@/lib/format';
import { useApp } from '@/lib/stores/app-store';
import { useAccount } from '@/lib/use-account';
import type { Bid } from '@/lib/bids';

type Stage = 'check' | 'settling' | 'done';

/**
 * Taking every offer worth taking, in one go.
 *
 * Six good offers was six sheets, six confirmations and six chances to lose
 * your nerve halfway — and the decision was never six decisions. It is one:
 * clear the ones that are at or near what the book says they are worth, and
 * keep the rest on the table.
 *
 * Which makes the breakdown the whole screen. A bulk action is exactly where
 * a marketplace is tempted to quote the sum of the offers and quietly pay the
 * sum after fees, so the cards are shown with their own numbers, the royalties
 * and the fees are added up where you can see them, and the figure on the
 * button is the figure that lands.
 */
export function SellAllSheet({
  bids,
  open,
  onOpenChange,
}: {
  bids: Bid[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const account = useAccount();
  const sellAll = useApp((s) => s.sellAll);
  const [stage, setStage] = useState<Stage>('check');
  /**
   * What went, kept.
   *
   * The list comes from the offers screen, and the moment the sale lands
   * every one of these stops being an offer on something you hold — so the
   * list empties under the sheet. Reading the receipt off a live list is how
   * a confirmation ends up saying nought cards for nought pounds.
   */
  const [settled, setSettled] = useState<{ bids: Bid[]; proceeds: number } | null>(null);

  const sums = bids.reduce(
    (acc, bid) => {
      const q = quote(bid.offer.price, bid.item.collection);
      acc.price += q.price;
      acc.royalty += q.royalty;
      acc.marketFee += q.marketFee;
      acc.networkFee += q.networkFee;
      acc.proceeds += q.proceeds;
      return acc;
    },
    { price: 0, royalty: 0, marketFee: 0, networkFee: 0, proceeds: 0 },
  );

  // What you paid for the lot, where the app knows it. The gain is the only
  // reason to take six offers at once rather than wait on them one by one.
  const gain = bids.reduce((sum, b) => sum + b.gain, 0);

  function confirm() {
    const going = bids;
    const proceeds = sums.proceeds;
    setStage('settling');
    window.setTimeout(() => {
      sellAll(
        account.id,
        going.map((bid) => ({
          collectibleId: bid.item.id,
          proceeds: quote(bid.offer.price, bid.item.collection).proceeds,
        })),
      );
      setSettled({ bids: going, proceeds });
      setStage('done');
    }, 1100);
  }

  function close(next: boolean) {
    if (stage === 'settling') return;
    onOpenChange(next);
    if (!next)
      window.setTimeout(() => {
        setStage('check');
        setSettled(null);
      }, 220);
  }

  return (
    <BottomSheet
      open={open}
      onOpenChange={close}
      title={stage === 'done' ? 'Sold' : `Sell all ${bids.length}`}
      description={stage === 'check' ? 'Every offer at or near estimate. The rest stay on the table' : undefined}
    >
      <Tint stops={bids[0]?.item.palette.stops} intensity={0.9}>
        <AnimatePresence mode="wait">
          {stage === 'settling' ? (
            <motion.div
              key="settling"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center gap-4 py-12"
            >
              <AnimatedMark className="h-16" cycle="1.6s" id="selling-all-grow" label="Selling" />
              <p className="text-sm text-muted-foreground">Transferring {bids.length} and settling…</p>
            </motion.div>
          ) : stage === 'done' ? (
            <motion.div
              key="done"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex flex-col items-center gap-4 py-6 text-center"
            >
              {/* The pile that left, fanned, with one tick on the lot. */}
              <span className="relative flex">
                {(settled?.bids ?? bids).slice(0, 5).map((bid, i) => (
                  <motion.span
                    key={bid.item.id}
                    initial={{ scale: 0.6, opacity: 0, y: 10 }}
                    animate={{ scale: 1, opacity: 1, y: 0 }}
                    transition={{
                      type: 'spring',
                      stiffness: 420,
                      damping: 24,
                      delay: i * 0.05,
                    }}
                    style={{ zIndex: 5 - i, marginLeft: i ? '-1.25rem' : 0 }}
                    className="block"
                  >
                    <Thumb
                      src={bid.item.thumb}
                      width={bid.item.width}
                      height={bid.item.height}
                      sizes="72px"
                      radius="rounded-xl"
                      className="size-[4.5rem] bg-[var(--tint-raised)] ring-2 ring-[var(--tint-bg)]"
                    />
                  </motion.span>
                ))}
                <motion.span
                  initial={{ scale: 0.3, opacity: 0 }}
                  animate={{ scale: [0.3, 1.18, 1], opacity: 1 }}
                  transition={{ duration: 0.5, delay: 0.3, ease: 'easeOut' }}
                  className="absolute -right-1.5 -bottom-1.5 grid size-7 place-items-center rounded-full bg-brand ring-4 ring-[var(--tint-bg)]"
                >
                  <Check className="size-4 text-primary-foreground" strokeWidth={3} />
                </motion.span>
              </span>
              <div>
                <p className="text-display text-[1.4rem] text-balance">
                  {formatBsv(settled?.proceeds ?? sums.proceeds)} BSV
                </p>
                <p className="mt-1 text-[0.85rem] text-pretty text-muted-foreground">
                  {settled?.bids.length ?? bids.length} cards went to their bidders.{' '}
                  {formatUsd(usd(settled?.proceeds ?? sums.proceeds))} landed in {account.name}.
                </p>
              </div>
              <Button variant="brand" size="xl" className="mt-1 w-full" onClick={() => close(false)}>
                Done
              </Button>
            </motion.div>
          ) : (
            <motion.div
              key="check"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col gap-4"
            >
              {/* What goes, each with the offer it is going into. Scrollable
                  rather than summarised: "6 cards" is a number, and the thing
                  you are about to agree to is six pictures. */}
              <ul className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
                {bids.map((bid) => (
                  <li key={bid.item.id} className="w-[4.5rem] shrink-0">
                    <Thumb
                      src={bid.item.thumb}
                      width={bid.item.width}
                      height={bid.item.height}
                      sizes="72px"
                      radius="rounded-xl"
                      className="size-[4.5rem] bg-[var(--tint-raised)]"
                    />
                    <span className="mt-1 block truncate text-[0.68rem] font-medium tabular-nums">
                      {formatBsv(bid.offer.price)}
                    </span>
                    <span className="block truncate text-[0.64rem] text-[var(--tint-muted-foreground)]">
                      {bid.offer.from}
                    </span>
                  </li>
                ))}
              </ul>

              <MoneyRows
                rows={[
                  {
                    label: 'Their offers',
                    hint: `${bids.length} cards`,
                    value: sums.price,
                  },
                  { label: 'Creator royalties', value: -sums.royalty },
                  { label: 'Marketplace fee', hint: '1%', value: -sums.marketFee },
                  {
                    label: 'Network fees',
                    value: -sums.networkFee,
                    display: 'Under a cent',
                    muted: true,
                  },
                ]}
                total={{ label: 'You receive', value: sums.proceeds, tone: 'receive' }}
              />

              {gain > 0 ? (
                <p className="px-0.5 text-[0.78rem] text-pretty text-muted-foreground">
                  That is <span className="font-semibold text-positive">{formatBsv(gain)} BSV</span> more than the lot
                  cost you.
                </p>
              ) : null}

              <Button variant="brand" size="xl" className="w-full" onClick={confirm}>
                <Zap className="size-4" />
                Sell all {bids.length} for {formatBsv(sums.proceeds)} BSV
              </Button>
            </motion.div>
          )}
        </AnimatePresence>
      </Tint>
    </BottomSheet>
  );
}
