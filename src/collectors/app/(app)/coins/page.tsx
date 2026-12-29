'use client';

import { useState } from 'react';

import Link from '@/link';
import { ArrowDownLeft, ArrowDownUp, ArrowUpRight } from 'lucide-react';
import { motion } from 'motion/react';
import { ActivityRow } from '@/components/activity-row';
import { AnimatedNumber } from '@/components/animated-number';
import { AssetRow } from '@/components/coins/asset-row';
import { Sparkline } from '@/components/market/sparkline';
import { Screen } from '@/components/shell/screen';
import { ScanButton } from '@/components/shell/scan-button';
import { FindButton } from '@/components/shell/find-button';
import { Button } from '@/components/ui/button';
import { useFeed } from '@/lib/use-feed';
import { cashValue } from '@/lib/data/accounts';
import { trail } from '@/lib/data/market';
import { formatPercent, formatUsd } from '@/lib/format';
import { valueOf } from '@/lib/portfolio';
import { useAccount, useOwnedItems } from '@/lib/use-account';
import { cn } from '@/lib/utils';

/**
 * The money side.
 *
 * Kept deliberately short. This is a collectible wallet and the coins tab is
 * the plumbing: what you hold, how to move it, and what has moved. The one
 * thing worth a headline is the total across *both* sides — a collector's net
 * worth is their cards plus their change, and showing only the cash is how a
 * wallet makes a serious collection look like pocket money.
 */
export default function CoinsPage() {
  const account = useAccount();
  const items = useOwnedItems();
  const collectibles = valueOf(items);
  const cash = cashValue(account);
  const everything = useFeed(account.id);
  // Two halves of one history. Coins by default, because this is the Cash
  // tab; the cards are here too because they moved through the same wallet
  // and a deck that shows you half its history is a deck you do not trust.
  const [showing, setShowing] = useState<'coins' | 'cards'>('coins');
  const feed = showing === 'coins' ? everything.filter((e) => e.assetId) : everything.filter((e) => e.collectibleId);

  const totalChange = account.assets.reduce((sum, a) => sum + a.change24h * a.balance * a.price, 0) / Math.max(1, cash);

  // A month of the whole deck — coins and cards together, which is the number
  // the headline is showing.
  const month = trail({
    seed: `deck:${account.id}`,
    end: cash + collectibles.usd,
    change: totalChange,
    days: 30,
    swing: 0.02,
  });

  return (
    <Screen
      large
      title="Cash"
      eyebrow={account.name}
      action={
        <>
          <FindButton />
          <ScanButton />
        </>
      }
    >
      <div className="flex flex-col gap-5 px-4 pt-2">
        <section className="relative overflow-hidden rounded-[1.6rem] bg-surface-raised p-4">
          <div
            aria-hidden
            className="pointer-events-none absolute -top-16 -right-10 size-48 rounded-full opacity-60"
            style={{
              background: 'radial-gradient(circle, rgba(161,255,139,0.26) 0%, rgba(1,1,1,0) 70%)',
            }}
          />
          <div className="relative">
            <p className="text-[0.66rem] font-medium tracking-wide text-muted-foreground uppercase">
              Everything in {account.name}
            </p>
            {/* The number and the shape of the month it came from, side by
                side: a total with no line behind it says what you have and
                nothing about how you got here. */}
            <div className="flex items-end justify-between gap-4">
              <div className="min-w-0">
                <p className="text-display mt-1 text-[2.3rem] leading-none tabular-nums">
                  <AnimatedNumber value={cash + collectibles.usd} format={(n) => formatUsd(n, { compact: true })} />
                </p>
                <p className="mt-1.5 text-[0.8rem] text-muted-foreground">
                  {formatUsd(cash)} in coins ·{' '}
                  <Link href="/collection" className="font-semibold underline">
                    {formatUsd(collectibles.usd)} in collectibles
                  </Link>
                </p>
              </div>
              <Sparkline
                values={month}
                className="h-12 w-[7.5rem] shrink-0"
                strokeWidth={2}
                interactive
                format={(n) => formatUsd(n, { compact: true })}
                label={(i, length) => (length - 1 - i === 0 ? 'today' : `${length - 1 - i}d ago`)}
              />
            </div>

            <div className="mt-4 flex gap-2">
              <Button variant="brand" size="xl" className="flex-1" asChild>
                <Link href="/send">
                  <ArrowUpRight className="size-4" />
                  Send
                </Link>
              </Button>
              <Button variant="secondary" size="xl" className="flex-1" asChild>
                <Link href="/receive">
                  <ArrowDownLeft className="size-4" />
                  Receive
                </Link>
              </Button>
              {/* Topping up is a swap in this wallet: the dollars are already
                  a coin, so there is no third flow to learn. */}
              {/* Icon only, but the same height and weight as the two beside
                  it — a third action half the size of its neighbours reads as
                  a secondary afterthought, and swapping is how you pay for
                  anything here. */}
              <Button
                variant="secondary"
                size="xl"
                className="aspect-square shrink-0 px-0"
                aria-label="Swap coins"
                asChild
              >
                <Link href="/coins/swap">
                  <ArrowDownUp className="size-[1.15rem]" />
                </Link>
              </Button>
            </div>
          </div>
        </section>

        <section className="flex flex-col gap-2">
          <div className="flex items-baseline justify-between gap-2 px-0.5">
            <h2 className="text-[1.05rem] font-bold">Coins</h2>
            <p
              className={cn(
                'text-[0.78rem] font-semibold tabular-nums',
                totalChange >= 0 ? 'text-positive' : 'text-destructive',
              )}
            >
              {formatPercent(totalChange)} today
            </p>
          </div>
          <ul className="flex flex-col gap-1.5">
            {account.assets.map((asset) => (
              <li key={asset.id}>
                <AssetRow asset={asset} />
              </li>
            ))}
          </ul>
        </section>

        <section className="flex flex-col gap-2">
          <div className="flex items-baseline justify-between gap-2 px-0.5">
            <h2 className="text-[1.05rem] font-bold">Recent</h2>
            <Link
              href="/activity"
              className="text-[0.78rem] font-semibold text-muted-foreground transition-colors hover:text-foreground"
            >
              Everything
            </Link>
          </div>

          {/* One pill that slides between the two, the same as every other
              segmented thing in the app. */}
          <div className="flex gap-1 self-start rounded-full bg-surface p-1">
            {(['coins', 'cards'] as const).map((which) => (
              <button
                key={which}
                type="button"
                onClick={() => setShowing(which)}
                aria-pressed={showing === which}
                className={cn(
                  'relative rounded-full px-3.5 py-1.5 text-[0.76rem] font-semibold transition-colors',
                  showing === which ? 'text-primary-foreground' : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {showing === which ? (
                  <motion.span
                    aria-hidden
                    layoutId="coins-feed-pill"
                    className="absolute inset-0 rounded-full bg-brand"
                    transition={{ type: 'spring', stiffness: 420, damping: 36, mass: 0.7 }}
                  />
                ) : null}
                <span className="relative">{which === 'coins' ? 'Coins' : 'Collectibles'}</span>
              </button>
            ))}
          </div>

          {feed.length ? (
            <ul className="flex flex-col gap-1.5">
              {feed.slice(0, 8).map((entry) => (
                <li key={entry.id}>
                  <ActivityRow entry={entry} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-0.5 py-6 text-center text-[0.84rem] text-muted-foreground">
              {showing === 'coins'
                ? 'No coins have moved through this deck yet.'
                : 'No collectibles have moved through this deck yet.'}
            </p>
          )}
        </section>
      </div>
    </Screen>
  );
}
