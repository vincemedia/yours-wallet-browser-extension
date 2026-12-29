'use client';

import Link from '@/link';
import { Check } from 'lucide-react';
import { Thumb } from '@/components/collectible/thumb';
import { RarityDot } from '@/components/collectible/trait-mark';
import { getCollection } from '@/lib/data/collections';
import { askingPrice, isListed, usd } from '@/lib/data/market';
import { formatBsv, formatUsd, ordinal } from '@/lib/format';
import type { Collectible } from '@/lib/types';
import { cn } from '@/lib/utils';

/**
 * One collectible, as a line.
 *
 * The grid is for looking and the list is for reading: a row can carry the set
 * it came from, where it ranks and what it is worth, which a tile the size of a
 * thumbnail cannot. Two hundred cards is also a scroll either way, and a row is
 * a third of the height.
 *
 * The same selection behaviour as the tile, because the view toggle must not
 * change what the screen can do.
 */
export function CollectibleRow({
  item,
  selectable = false,
  selected = false,
  onToggleSelected,
}: {
  item: Collectible;
  selectable?: boolean;
  selected?: boolean;
  onToggleSelected?: () => void;
}) {
  const collection = getCollection(item.collection);
  const listed = isListed(item);
  const price = askingPrice(item);

  const body = (
    <>
      <Thumb
        src={item.thumb}
        width={item.width}
        height={item.height}
        sizes="48px"
        radius="rounded-xl"
        className="size-12"
      />

      <span className="min-w-0 flex-1">
        <span className="block overflow-hidden text-[0.92rem] leading-tight font-semibold text-ellipsis whitespace-nowrap">
          {item.shortName}
        </span>
        <span className="mt-0.5 flex items-center gap-1.5 text-[0.72rem] text-muted-foreground">
          {item.rarityLabel && !collection?.uniformRarity ? (
            <RarityDot label={item.rarityLabel} className="size-4 shrink-0" />
          ) : null}
          <span className="min-w-0 overflow-hidden text-ellipsis whitespace-nowrap">{collection?.name}</span>
        </span>
      </span>

      <span className="shrink-0 text-right">
        <span className="block text-[0.88rem] leading-none font-bold tabular-nums">{formatUsd(usd(price))}</span>
        <span className="mt-1 block text-[0.68rem] text-muted-foreground tabular-nums">
          {listed ? `${formatBsv(price)} BSV` : ordinal(item.rank)}
        </span>
      </span>

      {selectable ? (
        <span
          aria-hidden
          className={cn(
            'flex size-6 shrink-0 items-center justify-center rounded-full border-2 transition-colors',
            selected ? 'border-transparent bg-brand text-primary-foreground' : 'border-border bg-surface',
          )}
        >
          {selected ? <Check className="size-3.5" /> : null}
        </span>
      ) : null}
    </>
  );

  const className =
    'flex w-full items-center gap-3 rounded-2xl bg-surface p-2.5 pr-4 text-left transition-colors hover:bg-secondary';

  if (selectable) {
    return (
      <button
        type="button"
        onClick={onToggleSelected}
        aria-pressed={selected}
        className={cn(className, selected && 'bg-accent')}
      >
        {body}
      </button>
    );
  }

  return (
    <Link href={`/collectible/${encodeURIComponent(item.id)}`} className={className}>
      {body}
    </Link>
  );
}
