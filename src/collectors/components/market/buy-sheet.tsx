'use client';

import { useState } from 'react';
import Image from '@/image';
import Link from '@/link';
import { AnimatePresence, motion } from 'motion/react';
import { Check, ShoppingBag, TriangleAlert } from 'lucide-react';
import { AnimatedMark } from '@/components/brand/animated-mark';
import { edgeFor, foilFor, HoloCard } from '@/components/collectible/holo-card';
import { Confetti } from '@/components/confetti';
import { MoneyRows, VsMark } from '@/components/market/trade-rows';
import { Tint } from '@/components/tint';
import { BottomSheet } from '@/components/ui/bottom-sheet';
import { Button } from '@/components/ui/button';
import { collectionSize, getCollection } from '@/lib/data/collections';
import { quote, tipRow } from '@/lib/data/fees';
import { askingPrice, usd } from '@/lib/data/market';
import { formatBsv, formatCompact, formatUsd, ordinal } from '@/lib/format';
import { useApp } from '@/lib/stores/app-store';
import { useAccount } from '@/lib/use-account';
import type { Collectible } from '@/lib/types';

type Stage = 'review' | 'settling' | 'done';

/**
 * Buying one collectible.
 *
 * Three states rather than an instant mutation: what it costs, a beat while it
 * settles, and confirmation that it is yours. The beat is the point — a
 * purchase that resolves on mousedown feels like a toggle, and the thing being
 * bought here is supposed to matter.
 *
 * Insufficient balance is answered before the button rather than after it: the
 * shortfall is named, with the amount, so the next move is obvious.
 */
export function BuySheet({
  item,
  price,
  seller,
  open,
  onOpenChange,
  onBought,
}: {
  item: Collectible | null;
  price: number;
  /** Who is selling, when the screen that opened this knows. */
  seller?: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onBought?: () => void;
}) {
  const account = useAccount();
  const buy = useApp((s) => s.buy);
  const tipping = useApp((s) => s.roundUp);
  const [stage, setStage] = useState<Stage>('review');

  if (!item) return null;
  const collection = getCollection(item.collection);
  const breakdown = quote(price, item.collection, tipping);
  const bsv = account.assets.find((a) => a.id === 'bsv');
  const balance = bsv?.balance ?? 0;
  const short = breakdown.total - balance;
  const affordable = short <= 0;

  function confirm() {
    setStage('settling');
    window.setTimeout(() => {
      buy(account.id, { collectibleId: item!.id, price: breakdown.total, from: seller });
      setStage('done');
      onBought?.();
    }, 1000);
  }

  function close(next: boolean) {
    if (stage === 'settling') return;
    onOpenChange(next);
    if (!next) window.setTimeout(() => setStage('review'), 220);
  }

  return (
    <BottomSheet
      open={open}
      onOpenChange={close}
      title={stage === 'done' ? 'Yours' : 'Buy'}
      description={stage === 'review' ? collection?.name : undefined}
    >
      <Tint stops={item.palette.stops} intensity={0.9}>
        <AnimatePresence mode="wait">
          {stage === 'settling' ? (
            <motion.div
              key="settling"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center gap-4 py-12"
            >
              <AnimatedMark className="h-16" cycle="1.6s" id="buying-grow" label="Buying" />
              <p className="text-sm text-muted-foreground">Settling on chain…</p>
            </motion.div>
          ) : stage === 'done' ? (
            <motion.div
              key="done"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="relative flex flex-col items-center gap-4 py-2 text-center"
            >
              <Confetti seed={item.id} className="-inset-x-6 -top-6 bottom-0" />

              {/* The thing itself, not a tick over a thumbnail. It arrives
                  turning, the way it does on its own screen, and keeps the
                  tilt afterwards — the first thing you do with something you
                  have just bought is turn it over. */}
              <motion.div
                initial={{ opacity: 0, scale: 0.82, rotateY: -46 }}
                animate={{ opacity: 1, scale: 1, rotateY: 0 }}
                transition={{ type: 'spring', stiffness: 180, damping: 20, mass: 0.9 }}
                style={{ transformPerspective: 1100 }}
                className="relative w-full max-w-[13rem]"
              >
                <HoloCard
                  src={item.image}
                  alt={item.name}
                  width={item.width}
                  height={item.height}
                  foil={foilFor(item.rarityLabel)}
                  edge={edgeFor(item.rarityLabel)}
                  rounded="rounded-[1.1rem]"
                />
                <motion.span
                  initial={{ scale: 0.4, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ type: 'spring', stiffness: 420, damping: 20, delay: 0.26 }}
                  className="absolute -right-2 -bottom-2 flex size-12 items-center justify-center rounded-full bg-brand shadow-[0_10px_30px_-10px_var(--brand-emerald)] ring-4 ring-[var(--tint-bg)]"
                >
                  <Check className="size-6 text-primary-foreground" strokeWidth={3} />
                </motion.span>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.22, duration: 0.3 }}
              >
                <p className="text-display text-[1.4rem] text-balance">{item.shortName}</p>
                <p className="mt-1 text-[0.85rem] text-pretty text-muted-foreground">
                  In {account.name}, for {formatBsv(breakdown.total)} BSV
                </p>
              </motion.div>
              <div className="relative mt-1 flex w-full gap-2">
                <Button variant="brand" size="xl" className="flex-1" asChild>
                  <Link href={`/collection/${item.collection}`}>See it in the set</Link>
                </Button>
                <Button variant="secondary" size="xl" onClick={() => close(false)}>
                  Done
                </Button>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="review"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col gap-4"
            >
              <div className="flex items-center gap-3.5 rounded-2xl bg-[var(--tint-raised)] p-3">
                <span className="relative size-16 shrink-0 overflow-hidden rounded-xl">
                  <Image src={item.thumb} alt="" fill sizes="64px" className="object-cover" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[1rem] leading-tight font-bold text-[var(--tint-foreground)]">
                    {item.shortName}
                  </span>
                  <span className="block truncate text-[0.74rem] text-[var(--tint-muted-foreground)]">
                    {item.rarityLabel ? `${item.rarityLabel} · ` : ''}
                    {ordinal(item.rank)} of {collection ? formatCompact(collectionSize(collection)) : '?'}
                  </span>
                  <span className="mt-1 block text-[0.74rem]">
                    <VsMark price={price} reference={askingPrice(item)} />
                  </span>
                </span>
              </div>

              <MoneyRows
                rows={[
                  { label: 'Price', value: breakdown.price },
                  { label: 'Network fee', value: breakdown.networkFee, display: 'Under a cent', muted: true },
                  ...(breakdown.tip ? [tipRow(breakdown.tip)] : []),
                ]}
                total={{ label: 'You pay', value: breakdown.total, tone: 'spend' }}
              />

              {affordable ? (
                <p className="text-center text-[0.76rem] text-muted-foreground tabular-nums">
                  From {account.name} · {formatBsv(balance)} BSV available
                </p>
              ) : (
                <div className="flex items-start gap-3 rounded-2xl bg-destructive/12 p-3.5 text-destructive">
                  <TriangleAlert className="mt-0.5 size-5 shrink-0" />
                  <p className="text-[0.8rem] leading-snug text-pretty">
                    {formatBsv(short)} BSV short in {account.name}. You hold {formatBsv(balance)} BSV (
                    {formatUsd(usd(balance))}).{' '}
                    <Link href="/coins/swap?to=bsv" className="font-semibold underline underline-offset-2">
                      Swap something into BSV
                    </Link>
                    , switch decks, or make an offer instead.
                  </p>
                </div>
              )}

              <Button variant="brand" size="xl" className="w-full" disabled={!affordable} onClick={confirm}>
                <ShoppingBag className="size-4" />
                {affordable ? `Buy for ${formatBsv(breakdown.total)} BSV` : 'Not enough BSV'}
              </Button>
            </motion.div>
          )}
        </AnimatePresence>
      </Tint>
    </BottomSheet>
  );
}
