'use client';

import Image from '@/image';
import { collectionSize } from '@/lib/data/collections';
import Link from '@/link';
import { useRef } from 'react';
import { ChevronRight, Megaphone } from 'lucide-react';
import { ProgressRing } from '@/components/progress-ring';
import { Tint } from '@/components/tint';
import { marketStats } from '@/lib/data/market';
import { formatBsv, formatCompact, formatPercent } from '@/lib/format';
import type { Collection } from '@/lib/types';
import { cn } from '@/lib/utils';

/**
 * The featured rail at the head of Explore.
 *
 * Big, swipable, one set at a time, each card wearing its own colours. Peek on
 * the next card rather than a full-bleed carousel, because a card that fills
 * the screen gives no hint that it moves, and a dot row underneath is a poor
 * substitute for seeing the edge of the next one.
 */
export function FeaturedRail({
  collections,
  className,
  /** Slugs in this rail that somebody paid to put there. */
  sponsored,
}: {
  collections: Collection[];
  className?: string;
  sponsored?: Set<string>;
}) {
  const scroller = useRef<HTMLDivElement>(null);

  return (
    <div
      ref={scroller}
      className={cn('no-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-1', className)}
    >
      {collections.map((collection, i) => (
        <FeaturedCard
          key={collection.slug}
          collection={collection}
          priority={i === 0}
          sponsored={sponsored?.has(collection.slug)}
        />
      ))}
    </div>
  );
}

function FeaturedCard({
  collection,
  priority,
  sponsored,
}: {
  collection: Collection;
  priority?: boolean;
  sponsored?: boolean;
}) {
  const stats = marketStats(collection.slug);

  return (
    <Tint stops={collection.palette.stops} intensity={0.85} className="snap-start">
      <Link
        href={`/collection/${collection.slug}`}
        className="group relative block w-[min(78vw,20rem)] shrink-0 overflow-hidden rounded-[1.6rem] bg-[var(--tint-raised)] p-2"
      >
        <div className="relative aspect-[5/6] w-full overflow-hidden rounded-[1.15rem]">
          <Image
            src={collection.cardArt.image}
            alt=""
            fill
            priority={priority}
            sizes="(max-width: 448px) 78vw, 320px"
            className="object-cover transition-transform duration-[var(--dur-slow)] ease-[var(--ease-out-soft)] group-hover:scale-[1.04]"
          />
          <div
            aria-hidden
            className="absolute inset-0 bg-gradient-to-t from-black/92 via-black/55 via-45% to-transparent to-80%"
          />

          {/* A paid card says so in the corner the category lives in, rather
              than adding a second badge somewhere quieter. The category is
              still there, after the word that matters more. */}
          <span className="absolute top-3 left-3 flex items-center gap-1 rounded-full bg-black/55 px-2.5 py-1 text-[0.62rem] font-bold tracking-wide text-white/90 uppercase backdrop-blur-sm">
            {sponsored ? (
              <>
                <Megaphone className="size-2.5" />
                Sponsored
                <span className="opacity-60">· {collection.category}</span>
              </>
            ) : (
              collection.category
            )}
          </span>

          <div className="absolute inset-x-0 bottom-0 p-4">
            <h3 className="text-display text-[1.35rem] leading-tight text-white text-balance">{collection.name}</h3>
            {collection.description ? (
              <p className="mt-1.5 line-clamp-2 text-[0.78rem] leading-snug text-pretty text-white/70">
                {collection.description}
              </p>
            ) : null}

            <div className="mt-3 flex items-center gap-3">
              <span className="rounded-full bg-white/12 px-3 py-1.5 text-[0.75rem] font-semibold text-white backdrop-blur-md tabular-nums">
                {formatBsv(stats.floor)} BSV floor
              </span>
              <span
                className={cn(
                  'text-[0.75rem] font-semibold tabular-nums',
                  stats.change24h >= 0 ? 'text-positive' : 'text-destructive',
                )}
              >
                {formatPercent(stats.change24h)}
              </span>
              <ChevronRight className="ml-auto size-4 text-white/60 transition-transform group-hover:translate-x-0.5" />
            </div>
          </div>
        </div>

        <dl className="flex items-center justify-between gap-2 px-4 py-3">
          <Stat label="Items" value={formatCompact(collectionSize(collection))} />
          <Stat label="Holders" value={formatCompact(stats.holders)} />
          <Stat label="Listed" value={String(stats.listed)} />
          <ProgressRing
            value={stats.listed / collectionSize(collection)}
            size={30}
            stroke={3}
            color="var(--tint-accent)"
          />
        </dl>
      </Link>
    </Tint>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="truncate text-[0.62rem] text-[var(--tint-muted-foreground)]">{label}</dt>
      <dd className="text-[0.92rem] leading-tight font-bold text-[var(--tint-foreground)] tabular-nums">{value}</dd>
    </div>
  );
}
