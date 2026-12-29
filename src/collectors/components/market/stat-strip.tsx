'use client';

import Link from '@/link';

import { AnimatedNumber } from '@/components/animated-number';
import { formatCompact, formatPercent, formatUsd } from '@/lib/format';
import { marketTotals, usd } from '@/lib/data/market';
import { cn } from '@/lib/utils';

/**
 * The market in six numbers.
 *
 * Volume leads because it is the only one that says whether anything is
 * happening; the rest are context. Compact notation throughout — a phone has no
 * room for $6,455,532.63 and nobody reads the cents.
 */
export function StatStrip() {
  const totals = marketTotals();

  return (
    <section className="relative overflow-hidden rounded-[1.6rem] bg-surface-raised p-4">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-20 -left-12 size-56 rounded-full opacity-50"
        style={{
          background: 'radial-gradient(circle, rgba(161,255,139,0.26) 0%, rgba(1,1,1,0) 70%)',
        }}
      />
      <div className="relative">
        <p className="text-[0.66rem] font-medium tracking-wide text-muted-foreground uppercase">Volume, all time</p>
        <p className="text-display mt-1 flex items-baseline gap-2 text-[2.1rem] leading-none tabular-nums">
          <AnimatedNumber value={usd(totals.volume)} format={(n) => formatUsd(n, { compact: true })} duration={1100} />
          <span
            className={cn('text-[0.85rem] font-semibold', totals.change24h >= 0 ? 'text-positive' : 'text-destructive')}
          >
            {formatPercent(totals.change24h)}
          </span>
        </p>

        <dl className="mt-4 grid grid-cols-4 gap-2 border-t border-border pt-3">
          {/* Four numbers that were four dead ends. Each one is a thing
              somebody might want to go and look at, and the screen that shows
              it already exists. */}
          <Stat label="Sales" value={formatCompact(totals.sales)} href="/market/activity" />
          <Stat label="Items" value={formatCompact(totals.items)} href="/market/buy" />
          <Stat label="Sets" value={String(totals.collections)} href="/market#sets" />
          <Stat label="Offers" value={formatCompact(totals.offers)} href="/market/buy?tab=offers" />
        </dl>
      </div>
    </section>
  );
}

function Stat({ label, value, href }: { label: string; value: string; href?: string }) {
  const inner = (
    <>
      <dt className="truncate text-[0.64rem] text-muted-foreground">{label}</dt>
      <dd className="text-[1rem] leading-tight font-bold tabular-nums">{value}</dd>
    </>
  );

  return href ? (
    <Link href={href} className="-m-1 min-w-0 rounded-xl p-1 transition-colors hover:bg-secondary/60">
      {inner}
    </Link>
  ) : (
    <div className="min-w-0">{inner}</div>
  );
}
