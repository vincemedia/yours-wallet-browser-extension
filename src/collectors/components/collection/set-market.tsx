'use client';

import { Sparkline } from '@/components/market/sparkline';
import { collectionSize } from '@/lib/data/collections';
import { askingPrice, costBasis, marketStats, usd } from '@/lib/data/market';
import { formatBsv, formatCompact, formatPercent, formatUsd } from '@/lib/format';
import { overWindow } from '@/lib/portfolio';
import type { Collectible, Collection } from '@/lib/types';
import { cn } from '@/lib/utils';

/**
 * What the set is doing, and what your share of it is worth.
 *
 * The page used to carry four bare figures in a row — floor, a percentage,
 * listed, holders — with nothing under them, so every number was in BSV and
 * anchored to nothing. And the thirty days of volume that `marketStats` has
 * generated since the beginning were drawn on no screen at all.
 *
 * Two things fix that and nothing else is added. Each figure gets the line
 * underneath that says what it means — the floor in dollars and which way it
 * moved, the listings as a share of the mint — and the volume gets the chart
 * it always had the data for. The chart is quiet on purpose: it is a shape
 * behind a number rather than the headline, because a set of twenty-five
 * paintings is not a ticker.
 *
 * The second row is the half a marketplace cannot show you: what this deck
 * paid, what it is worth now, and what somebody is standing ready to pay for
 * any one of them today. It is not drawn when you hold none of the set, which
 * leaves a clean three-up for a set you are only looking at.
 *
 * Deliberately no market cap. Floor times supply is a sensible number for a
 * thousand identical hoodies and a lie for twenty-five paintings, which is the
 * same lie that makes a floor-based comparison report a rare item as "1279%
 * over floor".
 */
export function SetMarket({
  collection,
  owned,
}: {
  collection: Collection;
  /** What this deck holds of the set. */
  owned: Collectible[];
}) {
  const stats = marketStats(collection.slug);
  const size = collectionSize(collection);

  const volume = stats.history.reduce((sum, day) => sum + day, 0);
  const trend = overWindow(stats.history);

  // Per item rather than floor times count: the floor prices the cheapest
  // thing in the set and nothing else in it.
  const paid = owned.reduce((sum, item) => sum + costBasis(item), 0);
  const worth = owned.reduce((sum, item) => sum + askingPrice(item), 0);
  const since = paid > 0 ? worth / paid - 1 : 0;

  return (
    <section className="overflow-hidden rounded-2xl bg-[var(--tint-surface)]">
      <div className="flex items-start justify-between gap-3 px-4 pt-3.5">
        <div className="min-w-0">
          <p className="text-[0.62rem] font-semibold tracking-[0.08em] text-[var(--tint-muted-foreground)] uppercase">
            Thirty days
          </p>
          <p className="mt-1 flex items-baseline gap-2 text-[1.15rem] leading-none font-bold tabular-nums">
            {formatBsv(volume)} BSV
            <span className={cn('text-[0.78rem]', trend >= 0 ? 'text-positive' : 'text-destructive')}>
              {formatPercent(trend)}
            </span>
          </p>
        </div>
        <p className="shrink-0 pt-0.5 text-right text-[0.68rem] text-[var(--tint-muted-foreground)] tabular-nums">
          {formatCompact(stats.sales)} sales
          <span className="block">all time</span>
        </p>
      </div>

      {/* A shape behind a number. Scrubbing reads a day out of it, which is
          the only interaction a thirty-point series can honestly support. */}
      <Sparkline
        values={stats.history}
        className="mt-2 h-12 w-full"
        color="var(--tint-accent)"
        interactive
        format={(n) => `${formatBsv(n)} BSV`}
        label={(i, length) => (length - 1 - i === 0 ? 'today' : `${length - 1 - i}d ago`)}
      />

      <dl className="grid grid-cols-3 gap-x-3 gap-y-3.5 px-4 pt-3 pb-4">
        <Cell
          label="Floor"
          value={`${formatBsv(stats.floor)} BSV`}
          sub={formatUsd(usd(stats.floor))}
          tail={formatPercent(stats.change24h)}
          tone={stats.change24h >= 0 ? 'up' : 'down'}
        />
        <Cell label="For sale" value={formatCompact(stats.listed)} sub={`${share(stats.listed, size)} of the set`} />
        {/* Holders are people. A count of them over the size of the mint is
            a ratio of two unlike things, so the line underneath says what the
            number means instead of dressing it as a percentage. */}
        <Cell label="Holders" value={formatCompact(stats.holders)} sub="hold at least one" />

        {owned.length ? (
          <>
            <Cell
              label="You paid"
              value={`${formatBsv(paid)} BSV`}
              sub={`for ${owned.length} of ${formatCompact(size)}`}
            />
            <Cell
              label="Worth now"
              value={`${formatBsv(worth)} BSV`}
              sub={formatPercent(since)}
              subTone={since >= 0 ? 'up' : 'down'}
            />
            {/* A collection-wide bid is the one offer that is good against
                any of them, which makes it the only honest answer to "what
                could I get for one today". */}
            <Cell label="Top bid" value={`${formatBsv(stats.topOffer)} BSV`} sub="on any of yours" />
          </>
        ) : null}
      </dl>
    </section>
  );
}

/** A share of the mint, never rounded to a flat zero. */
function share(part: number, whole: number): string {
  if (!whole) return '—';
  const pct = (part / whole) * 100;
  return `${pct < 0.1 ? pct.toFixed(2) : pct < 10 ? pct.toFixed(1) : Math.round(pct)}%`;
}

function Cell({
  label,
  value,
  sub,
  tail,
  tone,
  subTone,
}: {
  label: string;
  value: string;
  sub: string;
  /** A second, coloured fact on the same line as the first. */
  tail?: string;
  tone?: 'up' | 'down';
  subTone?: 'up' | 'down';
}) {
  return (
    <div className="min-w-0">
      <dt className="truncate text-[0.6rem] font-semibold tracking-[0.06em] text-[var(--tint-muted-foreground)] uppercase">
        {label}
      </dt>
      <dd className="mt-1 truncate text-[0.95rem] leading-none font-bold tabular-nums">{value}</dd>
      <dd
        className={cn(
          'mt-1 truncate text-[0.68rem] text-[var(--tint-muted-foreground)] tabular-nums',
          subTone === 'up' && 'text-positive',
          subTone === 'down' && 'text-destructive',
        )}
      >
        {sub}
        {tail ? (
          <span className={cn('ml-1.5', tone === 'up' && 'text-positive', tone === 'down' && 'text-destructive')}>
            {tail}
          </span>
        ) : null}
      </dd>
    </div>
  );
}
