'use client';

import { useState } from 'react';
import Link from '@/link';
import { notFound } from '@/navigation';
import { ArrowDownLeft, ArrowUpRight } from 'lucide-react';
import { motion } from 'motion/react';
import { ActivityRow } from '@/components/activity-row';
import { AnimatedNumber } from '@/components/animated-number';
import { Sparkline } from '@/components/market/sparkline';
import { AssetAbout } from '@/components/coins/asset-sheet-about';
import { Screen } from '@/components/shell/screen';
import { Button } from '@/components/ui/button';
import { useFeed } from '@/lib/use-feed';
import { daysBack, formatBsv, formatPercent, formatToken, formatUsd } from '@/lib/format';
import { trail } from '@/lib/data/market';
import { useAccount } from '@/lib/use-account';
import { cn } from '@/lib/utils';

/** One asset: what you hold, how it has moved, and what has moved it. */
/** How much of the past to show. Days, not months: the maths is simpler and
 * so is the label. */
const RANGES = {
  week: { label: '1W', days: 7 },
  month: { label: '1M', days: 30 },
  quarter: { label: '3M', days: 90 },
  year: { label: '1Y', days: 365 },
} as const;

type RangeKey = keyof typeof RANGES;

/** "today", "yesterday", "12 days ago" — the x axis, said in words. */
export default function AssetPage({ params }: { params: { id: string } }) {
  const { id } = params;
  const account = useAccount();
  const [range, setRange] = useState<RangeKey>('quarter');
  const [about, setAbout] = useState(false);
  const asset = account.assets.find((a) => a.id === id);
  if (!asset) notFound();

  const everything = useFeed(account.id);
  const feed = everything.filter((e) => e.assetId === asset.id);

  // A year of price, anchored on the live number so the chart ends where the
  // headline does. The range picker takes a tail off this rather than drawing
  // a new one, so switching from 30 days to 90 extends the same history
  // instead of showing a different past.
  const year = trail({
    seed: `price:${asset.id}`,
    end: asset.price,
    change: asset.change24h,
    days: 365,
    swing: asset.kind === 'stable' ? 0.0012 : 0.035,
  });
  const window = year.slice(-RANGES[range].days);

  const value = asset.balance * asset.price;

  return (
    <Screen
      back="/coins"
      title={asset.name}
      eyebrow={asset.ticker}
      // The same move the collection name makes on a collectible: the title is
      // where somebody looks to find out what they are looking at.
      onTitleClick={() => setAbout(true)}
    >
      <div className="flex flex-col gap-5 px-4 pt-2">
        <section className="rounded-[1.6rem] bg-surface-raised p-4">
          <p className="text-[0.66rem] font-medium tracking-wide text-muted-foreground uppercase">Your balance</p>
          <p className="text-display mt-1 text-[2.2rem] leading-none tabular-nums">
            <AnimatedNumber
              value={asset.balance}
              format={(n) => (asset.kind === 'bsv' ? formatBsv(n) : formatToken(n, asset.decimals))}
            />
            <span className="ml-1.5 text-[1rem] font-semibold text-muted-foreground">{asset.ticker}</span>
          </p>
          <p className="mt-1.5 flex items-baseline gap-2 text-[0.85rem] text-muted-foreground tabular-nums">
            <AnimatedNumber value={value} format={formatUsd} />
            {asset.change24h !== 0 ? (
              <span className={cn('font-semibold', asset.change24h >= 0 ? 'text-positive' : 'text-destructive')}>
                {formatPercent(asset.change24h)} today
              </span>
            ) : null}
          </p>

          <Sparkline
            values={window}
            className="mt-6 h-24 w-full"
            strokeWidth={2}
            color={asset.color}
            interactive
            format={(n) => formatUsd(n, { precise: true })}
            label={(i, length) => daysBack(length - 1 - i)}
          />

          {/* One pill that moves rather than four that blink: the chart under
              it grows into its new shape, and a selection that teleports while
              the line slides reads as two unrelated things happening. */}
          <div className="mt-3 flex gap-1 rounded-full bg-surface p-1">
            {(Object.keys(RANGES) as RangeKey[]).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setRange(key)}
                aria-pressed={range === key}
                className={cn(
                  'relative flex-1 rounded-full py-1.5 text-[0.74rem] font-semibold transition-colors',
                  range === key ? 'text-primary-foreground' : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {range === key ? (
                  <motion.span
                    aria-hidden
                    layoutId="range-pill"
                    className="absolute inset-0 rounded-full bg-brand"
                    transition={{ type: 'spring', stiffness: 420, damping: 36, mass: 0.7 }}
                  />
                ) : null}
                <span className="relative">{RANGES[key].label}</span>
              </button>
            ))}
          </div>

          <div className="mt-4 flex gap-2">
            <Button variant="brand" size="xl" className="flex-1" asChild>
              <Link href={`/send?asset=${asset.id}`}>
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
          </div>
        </section>

        <section className="flex flex-col gap-2">
          <h2 className="px-0.5 text-[1.05rem] font-bold">Activity</h2>
          {feed.length ? (
            <ul className="flex flex-col gap-1.5">
              {feed.map((entry) => (
                <li key={entry.id}>
                  <ActivityRow entry={entry} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="rounded-2xl bg-surface p-5 text-center text-sm text-muted-foreground">
              Nothing has moved yet.
            </p>
          )}
        </section>
      </div>

      <AssetAbout asset={asset} assets={account.assets} open={about} onOpenChange={setAbout} />
    </Screen>
  );
}
