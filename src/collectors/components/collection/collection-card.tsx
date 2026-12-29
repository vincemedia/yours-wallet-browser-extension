'use client';

import { collectionSize } from '@/lib/data/collections';
import Link from '@/link';
import Image from '@/image';
import { Thumb } from '@/components/collectible/thumb';
import { ProgressRing } from '@/components/progress-ring';
import { Tint } from '@/components/tint';
import { marketStats } from '@/lib/data/market';
import { formatCompact, formatPercent, formatUsd } from '@/lib/format';
import { valueOf } from '@/lib/portfolio';
import type { Collectible, Collection } from '@/lib/types';
import { cn } from '@/lib/utils';

/**
 * A collection as a folder on a shelf.
 *
 * The artwork fills the card and the text sits on a scrim over it, the way the
 * collecting apps do it, rather than a thumbnail beside a label. At two columns
 * on a phone the picture is the only thing that identifies a set from across
 * the screen — a name in 11px does not.
 *
 * The ring is the hook: a set you are 60% of the way through looks different
 * from one you have two of, before you read a single number.
 */
export function CollectionCard({
  collection,
  owned,
  className,
  href,
  priority = false,
}: {
  collection: Collection;
  owned: Collectible[];
  className?: string;
  href?: string;
  /** The first row is the largest paint on the Collection tab. */
  priority?: boolean;
}) {
  const size = collectionSize(collection);
  const completion = owned.length / size;
  const value = valueOf(owned);
  const stats = marketStats(collection.slug);

  return (
    <Tint stops={collection.palette.stops} intensity={0.55}>
      <Link
        href={href ?? `/collection/${collection.slug}`}
        className={cn(
          'group relative block overflow-hidden rounded-[1.4rem] bg-[var(--tint-raised)]',
          'transition-transform duration-[var(--dur-quick)] ease-[var(--ease-out-soft)] active:scale-[0.98]',
          className,
        )}
      >
        <div className="relative aspect-[4/5] w-full overflow-hidden">
          <Image
            src={collection.cardArt.thumb}
            alt=""
            fill
            priority={priority}
            sizes="(max-width: 448px) 50vw, 224px"
            className="object-cover transition-transform duration-[var(--dur-slow)] ease-[var(--ease-out-soft)] group-hover:scale-[1.04]"
          />
          {/* Two scrims, not one: the ring sits on the artwork at the top and a
              single bottom-up gradient leaves it fighting whatever is behind it. */}
          <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/92 via-black/45 to-transparent" />
          <div
            aria-hidden
            className="absolute top-0 right-0 size-24 bg-[radial-gradient(circle_at_top_right,rgba(0,0,0,0.6),transparent_70%)]"
          />

          <div className="absolute top-2.5 right-2.5">
            <ProgressRing value={completion} size={38} stroke={3.5} color="var(--tint-accent)">
              <span className="text-[0.6rem] font-bold text-white tabular-nums">{Math.round(completion * 100)}</span>
            </ProgressRing>
          </div>

          <div className="absolute inset-x-0 bottom-0 p-3">
            <p className="line-clamp-2 text-[0.92rem] leading-tight font-bold text-balance text-white">
              {collection.name}
            </p>
            <p className="mt-0.5 text-[0.7rem] text-white/70 tabular-nums">
              {owned.length} of {formatCompact(size)}
            </p>
          </div>
        </div>

        <div className="flex items-end justify-between gap-2 px-3 py-2.5">
          <div className="min-w-0">
            <p className="text-[0.62rem] font-medium tracking-wide text-[var(--tint-muted-foreground)] uppercase">
              Value
            </p>
            <p className="text-[1.05rem] leading-none font-bold text-[var(--tint-foreground)] tabular-nums">
              {formatUsd(value.usd, { compact: true })}
            </p>
          </div>
          <p
            className={cn(
              'text-[0.72rem] font-semibold tabular-nums',
              stats.change24h >= 0 ? 'text-positive' : 'text-destructive',
            )}
          >
            {formatPercent(stats.change24h)}
          </p>
        </div>
      </Link>
    </Tint>
  );
}

/** The same holding as a row, for list mode. */
export function CollectionRow({
  collection,
  owned,
  href,
}: {
  collection: Collection;
  owned: Collectible[];
  href?: string;
}) {
  const size = collectionSize(collection);
  const completion = owned.length / size;
  const value = valueOf(owned);
  const stats = marketStats(collection.slug);

  return (
    <Tint stops={collection.palette.stops} intensity={0.35}>
      <Link
        href={href ?? `/collection/${collection.slug}`}
        className="flex items-center gap-3 rounded-2xl bg-[var(--tint-raised)] p-2.5 transition-colors active:bg-[var(--tint-surface)]"
      >
        {/* A fixed slot with the artwork centred in it, rather than a box
            that is as wide as whatever is in it. A portrait card is narrower
            than a square cover, and left-aligning both means the names beside
            them start at two different places down the same column.

            Inside the slot it is the usual rule: shown whole, and rounded
            only where the picture reaches its own corners. */}
        <span className="flex w-20 shrink-0 justify-center">
          <Thumb
            src={collection.cardArt.thumb}
            width={collection.cardArt.width}
            height={collection.cardArt.height}
            sizes="80px"
            radius="rounded-xl"
            className="size-14"
          />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[0.95rem] leading-tight font-semibold text-[var(--tint-foreground)]">
            {collection.name}
          </p>
          <p className="text-xs text-[var(--tint-muted-foreground)] tabular-nums">
            {owned.length} of {formatCompact(size)} · {collection.category}
          </p>
        </div>
        <div className="shrink-0 text-right">
          <p className="text-[0.95rem] leading-none font-bold text-[var(--tint-foreground)] tabular-nums">
            {formatUsd(value.usd, { compact: true })}
          </p>
          <p
            className={cn(
              'mt-1 text-[0.72rem] font-semibold tabular-nums',
              stats.change24h >= 0 ? 'text-positive' : 'text-destructive',
            )}
          >
            {formatPercent(stats.change24h)}
          </p>
        </div>
        <ProgressRing value={completion} size={34} stroke={3} color="var(--tint-accent)" />
      </Link>
    </Tint>
  );
}
