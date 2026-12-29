'use client';

import { useState } from 'react';
import { Info } from 'lucide-react';
import { AnimatedNumber } from '@/components/animated-number';
import { SpotValueSheet } from '@/components/collection/spot-value-sheet';
import { collectionSize } from '@/lib/data/collections';
import { ProgressRing } from '@/components/progress-ring';
import { Sparkline } from '@/components/market/sparkline';
import { formatCompact, formatPercent, formatUsd } from '@/lib/format';
import { overWindow, spotTrail, valueOf } from '@/lib/portfolio';
import { useAccount, useHoldings, useOwnedItems } from '@/lib/use-account';
import { cn } from '@/lib/utils';

/**
 * What the whole collection is worth, how it got there, and how far through it
 * you are.
 *
 * Three answers rather than one: value answers "what do I have", completion
 * answers "what am I missing", and the line answers "is this going anywhere" —
 * which is the question that brings somebody back tomorrow. A collector opens
 * the app for one of the three depending on the day, and a daily screen whose
 * headline number has no shape behind it is a screen you check once.
 *
 * Ninety days and no axes, because at this size a grid is noise and the only
 * thing worth reading at a glance is up or down and how rough. The full
 * stretch, with ranges and a number under your finger, is a tap away in the
 * sheet the (i) opens — along with the admission that all of it is an
 * estimate.
 */
export function PortfolioCard() {
  const [explaining, setExplaining] = useState(false);
  const account = useAccount();
  const holdings = useHoldings();
  const items = useOwnedItems();
  const value = valueOf(items);

  const total = holdings.reduce((sum, h) => sum + collectionSize(h.collection), 0);
  const completion = total > 0 ? items.length / total : 0;

  // Keyed on the deck rather than on the value, so the line is the same line
  // after you buy something: a new seed every time the total changes would
  // redraw a different history on every purchase.
  const quarter = spotTrail(account.id, value.usd, 365).slice(-90);
  const moved = overWindow(quarter);

  return (
    <section className="relative overflow-hidden rounded-[1.6rem] bg-surface-raised p-4">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-16 -right-10 size-48 rounded-full opacity-60"
        style={{
          background: 'radial-gradient(circle, rgba(52,211,153,0.3) 0%, rgba(1,1,1,0) 70%)',
        }}
      />
      <div className="relative flex items-start justify-between gap-4">
        <div className="min-w-0">
          {/* "Collection value" was a claim the app cannot support: the
              number is every item at its estimate, and an estimate is a guess
              about a thing nobody has bought. Spot says what it is, and the
              (i) is where the honest second number lives. */}
          <button
            type="button"
            onClick={() => setExplaining(true)}
            className="flex items-center gap-1.5 text-[0.68rem] font-medium tracking-wide text-muted-foreground uppercase transition-colors hover:text-foreground"
          >
            Spot value
            <Info className="size-3" />
          </button>
          <p className="text-display mt-1 text-[2.1rem] leading-none tabular-nums">
            <AnimatedNumber value={value.usd} format={(n) => formatUsd(n, { compact: value.usd >= 100_000 })} />
          </p>
          <p className="mt-1.5 flex items-baseline gap-1.5 text-[0.82rem]">
            <span className={cn('font-semibold tabular-nums', value.delta >= 0 ? 'text-positive' : 'text-destructive')}>
              {formatPercent(value.deltaPct)}
            </span>
            <span className="text-muted-foreground">since you bought in</span>
          </p>
        </div>

        <ProgressRing value={completion} size={64} stroke={6}>
          <span className="text-center leading-none">
            <span className="block text-[0.95rem] font-bold tabular-nums">
              <AnimatedNumber value={completion * 100} format={(n) => `${Math.round(n)}%`} duration={700} />
            </span>
          </span>
        </ProgressRing>
      </div>

      {/* Only where there is something to draw. An empty deck gets a flat
          line at nothing, which is a chart pretending to be data. */}
      {items.length ? (
        <button
          type="button"
          onClick={() => setExplaining(true)}
          className="relative mt-3 block w-full text-left"
          aria-label="Ninety days of this deck's estimate"
        >
          <Sparkline
            values={quarter}
            className="h-10 w-full"
            strokeWidth={1.8}
            color={moved >= 0 ? 'var(--brand-mint)' : 'var(--destructive)'}
          />
          <span className="mt-1 flex items-baseline gap-1.5 text-[0.7rem]">
            <span className={cn('font-semibold tabular-nums', moved >= 0 ? 'text-positive' : 'text-destructive')}>
              {formatPercent(moved)}
            </span>
            <span className="text-muted-foreground">over 90 days</span>
          </span>
        </button>
      ) : null}

      <dl className="relative mt-4 grid grid-cols-3 gap-2 border-t border-border pt-3">
        <Stat label="Collectibles" value={String(items.length)} />
        <Stat label="Sets" value={String(holdings.length)} />
        <Stat label="Missing" value={formatCompact(Math.max(0, total - items.length))} />
      </dl>
      <p className="relative mt-2 text-[0.7rem] text-muted-foreground">
        Held in {account.name} · {account.handle}
      </p>

      <SpotValueSheet open={explaining} onOpenChange={setExplaining} />
    </section>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-[0.66rem] text-muted-foreground">{label}</dt>
      <dd className="text-[1.05rem] leading-tight font-bold tabular-nums">{value}</dd>
    </div>
  );
}
