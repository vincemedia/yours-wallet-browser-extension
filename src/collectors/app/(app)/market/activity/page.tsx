'use client';

import { useMemo } from 'react';
import Link from '@/link';
import { ArrowUpRight } from 'lucide-react';
import { ActivityRow } from '@/components/activity-row';
import { Sparkline } from '@/components/market/sparkline';
import { marketTape } from '@/lib/data/activity';
import { collections } from '@/lib/data/collections';
import { marketStats, marketTotals, usd } from '@/lib/data/market';
import { formatCompact, formatPercent, formatUsd } from '@/lib/format';
import { useAccount } from '@/lib/use-account';
import { cn } from '@/lib/utils';

/**
 * The tape.
 *
 * What the market did. Your own half of it used to live here too, behind a
 * switch — which meant a collector's own history was a sub-tab of somebody
 * else's marketplace. It has a screen of its own now and this one keeps the
 * hop across, because the two feeds are the same shape and the question
 * "was that me or everyone?" is a real one.
 */
export default function ActivityPage() {
  const account = useAccount();

  const totals = marketTotals();
  const history = useMemo(() => {
    const series = collections.map((c) => marketStats(c.slug).history);
    return series[0].map((_, day) => series.reduce((sum, s) => sum + s[day], 0));
  }, []);

  const entries = marketTape(50);

  return (
    <div className="flex flex-col gap-5 pt-2">
      <section className="mx-4 overflow-hidden rounded-[1.6rem] bg-surface-raised p-4">
        <p className="text-[0.66rem] font-medium tracking-wide text-muted-foreground uppercase">Thirty-day volume</p>
        <p className="text-display mt-1 flex items-baseline gap-2 text-[1.9rem] leading-none tabular-nums">
          {formatUsd(usd(history.reduce((a, b) => a + b, 0)), { compact: true })}
          <span
            className={cn('text-[0.82rem] font-semibold', totals.change24h >= 0 ? 'text-positive' : 'text-destructive')}
          >
            {formatPercent(totals.change24h)}
          </span>
        </p>
        <Sparkline
          values={history}
          className="mt-5 h-16 w-full"
          strokeWidth={2}
          interactive
          format={(n) => formatUsd(usd(n), { compact: true })}
          label={(i, length) => (length - 1 - i === 0 ? 'today' : `${length - 1 - i}d ago`)}
        />
        <p className="mt-2 text-[0.72rem] text-muted-foreground tabular-nums">
          {formatCompact(totals.sales)} sales across {totals.collections} collections
        </p>
      </section>

      <div className="no-scrollbar flex gap-1.5 overflow-x-auto px-4">
        <span className="flex h-9 shrink-0 items-center rounded-full bg-brand px-4 text-[0.85rem] font-semibold text-primary-foreground">
          Everyone
        </span>
        <Link
          href="/activity"
          className="flex h-9 shrink-0 items-center gap-1 rounded-full bg-surface px-4 text-[0.85rem] font-semibold text-muted-foreground transition-colors hover:text-foreground"
        >
          {account.name}
          <ArrowUpRight className="size-3.5" />
        </Link>
      </div>

      <ul className="flex flex-col gap-1.5 px-4">
        {entries.map((entry) => (
          <li key={entry.id}>
            <ActivityRow entry={entry} />
          </li>
        ))}
        {entries.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted-foreground">The tape is quiet.</p>
        ) : null}
      </ul>
    </div>
  );
}
