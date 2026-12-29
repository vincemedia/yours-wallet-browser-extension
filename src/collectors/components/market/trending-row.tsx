'use client';

import Image from '@/image';
import Link from '@/link';
import { Sparkline } from '@/components/market/sparkline';
import { formatBsv, formatCompact, formatPercent } from '@/lib/format';
import type { Collection, MarketStats } from '@/lib/types';
import { cn } from '@/lib/utils';

/**
 * A set in a ranked list.
 *
 * Floor, move, and thirty days of volume as a sparkline — the three things that
 * decide whether a row is worth tapping. The sparkline is doing most of the
 * work: a percentage tells you about yesterday, a line tells you whether
 * yesterday was a blip.
 */
export function TrendingRow({
  rank,
  collection,
  stats,
}: {
  /** Its place in the ranking. Omitted where the list is not one. */
  rank?: number;
  collection: Collection;
  stats: MarketStats;
}) {
  const up = stats.change24h >= 0;

  return (
    <Link
      href={`/collection/${collection.slug}`}
      className="flex items-center gap-3 rounded-2xl bg-surface p-2.5 transition-colors hover:bg-secondary"
    >
      {rank != null ? (
        <span className="w-4 shrink-0 text-center text-[0.75rem] font-bold text-muted-foreground tabular-nums">
          {rank}
        </span>
      ) : null}
      <div className="relative size-12 shrink-0 overflow-hidden rounded-xl">
        <Image src={collection.cardArt.thumb} alt="" fill sizes="48px" className="object-cover" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[0.9rem] leading-tight font-semibold">{collection.name}</p>
        <p className="text-[0.72rem] text-muted-foreground tabular-nums">
          {formatCompact(stats.holders)} holders · {stats.listed} listed
        </p>
      </div>
      <Sparkline
        values={stats.history}
        className="h-7 w-14 shrink-0"
        color={up ? 'var(--brand-mint)' : 'var(--destructive)'}
      />
      {/* The row ends in a number; without the padding it ends on the
          card edge, and a figure touching a rounded corner reads as
          clipped. */}
      <div className="w-[4.2rem] shrink-0 pr-1 text-right">
        <p className="text-[0.88rem] leading-none font-bold tabular-nums">{formatBsv(stats.floor)}</p>
        <p className={cn('mt-1 text-[0.72rem] font-semibold tabular-nums', up ? 'text-positive' : 'text-destructive')}>
          {formatPercent(stats.change24h)}
        </p>
      </div>
    </Link>
  );
}
